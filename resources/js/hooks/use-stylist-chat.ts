import type { StylistTurn } from '@/types/shop';
import { useCallback, useEffect, useState } from 'react';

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
    const sendable = turns.filter((turn) => !turn.failed).slice(-MAX_TURNS);
    // The server wants the conversation to start with the shopper.
    const start = sendable.findIndex((turn) => turn.role === 'user');

    return sendable.slice(Math.max(0, start)).map((turn) => ({
        role: turn.role,
        content: turn.content,
        ...(turn.outfits?.length ? { outfits: turn.outfits.map((o) => ({ title: o.title, productIds: o.items.map((i) => i.product.id) })) } : {}),
    }));
}

/**
 * The AI stylist conversation: kept in sessionStorage so it survives moving
 * between pages, sent to `stylist.messages` one question at a time.
 */
export function useStylistChat() {
    const [turns, setTurns] = useState<StylistTurn[]>(load);
    const [pending, setPending] = useState(false);

    useEffect(() => save(turns), [turns]);

    const send = useCallback(
        async (text: string, history?: StylistTurn[]) => {
            const content = text.trim();
            if (!content || pending) return;

            const next: StylistTurn[] = [...(history ?? turns).filter((t) => !t.failed), { role: 'user', content, at: Date.now() }];
            setTurns(next);
            setPending(true);

            try {
                const response = await fetch(route('stylist.messages'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-XSRF-TOKEN': xsrfToken() },
                    body: JSON.stringify({ messages: toRequest(next) }),
                });
                const data = await response.json().catch(() => ({}));

                if (response.status === 429) throw new Error('That’s a lot of questions at once. Give it a minute and try again.');
                if (!response.ok && !data.reply) throw new Error(data.message ?? 'Sorry, something went wrong. Please try again.');

                setTurns([...next, { role: 'assistant', content: data.reply, outfits: data.outfits ?? [], failed: !response.ok, at: Date.now() }]);
            } catch (error) {
                setTurns([
                    ...next,
                    {
                        role: 'assistant',
                        content: error instanceof Error ? error.message : 'Sorry, something went wrong.',
                        failed: true,
                        at: Date.now(),
                    },
                ]);
            } finally {
                setPending(false);
            }
        },
        [pending, turns],
    );

    /** Ask the last question again (after a failed reply). */
    const retry = useCallback(() => {
        const index = turns.map((t) => t.role).lastIndexOf('user');
        if (index >= 0) send(turns[index].content, turns.slice(0, index));
    }, [send, turns]);

    const reset = useCallback(() => setTurns([]), []);

    return { turns, pending, send, retry, reset };
}
