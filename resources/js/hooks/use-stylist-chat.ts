import type { PreparedImage } from '@/lib/image';
import type { StylistOutfit, StylistTurn } from '@/types/shop';
import { useCallback, useEffect, useRef, useState } from 'react';

const STORAGE_KEY = 'loom-lane-stylist';

/** Most turns sent back to the server (it rejects more). */
const MAX_TURNS = 20;

/** Laravel's CSRF token, from the cookie it sets on every response. */
function xsrfToken(): string {
    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : '';
}

function load(): StylistTurn[] {
    try {
        const saved = sessionStorage.getItem(STORAGE_KEY);
        return saved ? (JSON.parse(saved) as StylistTurn[]) : [];
    } catch {
        return [];
    }
}

function save(turns: StylistTurn[]) {
    try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(turns));
    } catch {
        // Private mode or storage full: the chat still works, it just won't survive a reload.
    }
}

/** The conversation as the server expects it: plain text, with earlier outfits noted by product id. */
function toRequest(turns: StylistTurn[]) {
    const sendable = turns.filter((turn) => !turn.failed && !turn.notice).slice(-MAX_TURNS);
    // The server wants the conversation to start with the shopper.
    const start = sendable.findIndex((turn) => turn.role === 'user');

    return sendable.slice(Math.max(0, start)).map((turn) => ({
        role: turn.role,
        content: turn.content,
        ...(turn.outfits?.length ? { outfits: turn.outfits.map((o) => ({ title: o.title, productIds: o.items.map((i) => i.product.id) })) } : {}),
        ...(turn.image ? { hadImage: true } : {}),
    }));
}

const RATE_LIMITED = 'That’s a lot of questions at once. Give it a minute and try again.';
const SOMETHING_WENT_WRONG = 'Sorry, something went wrong. Please try again.';

const userTurn = (content: string, image?: PreparedImage): StylistTurn => ({ role: 'user', content, at: Date.now(), image: image?.thumbnail });
const failedTurn = (content: string): StylistTurn => ({ role: 'assistant', content, failed: true, at: Date.now() });

/**
 * Ask the stylist and turn the response into the assistant's turn. Throws with
 * a message for the shopper when there's no reply to show.
 */
/** Attach the photo to the newest message (earlier ones only say they had one). */
function withImage(messages: ReturnType<typeof toRequest>, image?: PreparedImage) {
    if (!image || messages.length === 0) return messages;
    const last = messages[messages.length - 1];

    return [...messages.slice(0, -1), { ...last, image: { data: image.data, mediaType: image.mediaType } }];
}

/** One Server-Sent Event from the stylist stream. */
type StreamEvent =
    | { event: 'text'; data: { delta: string } }
    | { event: 'outfit'; data: StylistOutfit }
    | { event: 'done'; data: { reply: string; failed: boolean } };

function parseEvent(raw: string): StreamEvent | null {
    const event = raw.match(/^event: (.+)$/m)?.[1];
    const data = raw.match(/^data: (.*)$/m)?.[1];
    if (!event || data === undefined) return null;
    try {
        return { event, data: JSON.parse(data) } as StreamEvent;
    } catch {
        return null;
    }
}

/** Apply one event to the reply being built. */
function applyEvent(turn: StylistTurn, { event, data }: StreamEvent): StylistTurn {
    switch (event) {
        case 'text':
            return { ...turn, content: turn.content + data.delta };
        case 'outfit':
            return { ...turn, outfits: [...(turn.outfits ?? []), data] };
        case 'done':
            return { ...turn, content: data.reply, failed: data.failed, done: true };
    }
}

/**
 * Ask the stylist and read its reply as a stream: text as it's written,
 * outfits as they're shown. `onUpdate` gets the reply so far after each event.
 * Throws with a message for the shopper when there's no reply to show.
 */
async function streamReply(conversation: StylistTurn[], onUpdate: (turn: StylistTurn) => void, image?: PreparedImage): Promise<StylistTurn> {
    const response = await fetch(route('stylist.stream'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream', 'X-XSRF-TOKEN': xsrfToken() },
        body: JSON.stringify({ messages: withImage(toRequest(conversation), image) }),
    });

    // Errors before the stream starts (rate limit, validation, switched off) come back as JSON.
    if (!response.ok || !response.body || !response.headers.get('Content-Type')?.includes('text/event-stream')) {
        const data = await response.json().catch(() => ({}));
        throw new Error(response.status === 429 ? RATE_LIMITED : (data.message ?? SOMETHING_WENT_WRONG));
    }

    let turn: StylistTurn = { role: 'assistant', content: '', outfits: [], at: Date.now() };
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';

    for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;

        let end: number;
        while ((end = buffer.indexOf('\n\n')) >= 0) {
            const event = parseEvent(buffer.slice(0, end));
            buffer = buffer.slice(end + 2);
            if (event) {
                turn = applyEvent(turn, event);
                onUpdate(turn);
            }
        }
    }

    // A stream cut off before `done` (e.g. the connection dropped) is a failure, keeping what arrived.
    if (!turn.done) {
        if (!turn.content && !turn.outfits?.length) throw new Error(SOMETHING_WENT_WRONG);
        turn = { ...turn, failed: true };
    }

    // `done` only tracks the stream; it isn't part of the saved conversation.
    return { ...turn, done: undefined };
}

/**
 * The AI stylist conversation: kept in sessionStorage so it survives moving
 * between pages, sent to `stylist.messages` one question at a time.
 */
export function useStylistChat() {
    const [turns, setTurns] = useState<StylistTurn[]>(load);
    const [pending, setPending] = useState(false);
    // The full-size photo last sent, kept in memory only for a retry.
    const lastImage = useRef<PreparedImage | undefined>(undefined);

    useEffect(() => {
        save(turns);
    }, [turns]);

    const send = useCallback(
        async (text: string, history?: StylistTurn[], image?: PreparedImage) => {
            const content = text.trim() || (image ? 'Find me something like this.' : '');
            if (!content || pending) return;
            lastImage.current = image;

            const conversation = [...(history ?? turns).filter((turn) => !turn.failed), userTurn(content, image)];
            setTurns(conversation);
            setPending(true);

            try {
                const reply = await streamReply(conversation, (partial) => setTurns([...conversation, partial]), image);
                setTurns([...conversation, reply]);
            } catch (error) {
                setTurns([...conversation, failedTurn(error instanceof Error ? error.message : SOMETHING_WENT_WRONG)]);
            } finally {
                setPending(false);
            }
        },
        [pending, turns],
    );

    /** Ask the last question again (after a failed reply). */
    const retry = useCallback(() => {
        const index = turns.map((turn) => turn.role).lastIndexOf('user');
        // Resend the full photo with the question it came with (only its thumbnail is kept in the chat).
        if (index >= 0) send(turns[index].content, turns.slice(0, index), turns[index].image ? lastImage.current : undefined);
    }, [send, turns]);

    const reset = useCallback(() => setTurns([]), []);

    /** Show a note in the chat without asking the stylist anything. */
    const notice = useCallback((content: string) => {
        setTurns((current) => [...current, { role: 'assistant', content, notice: true, at: Date.now() }]);
    }, []);

    return { turns, pending, send, retry, reset, notice };
}
