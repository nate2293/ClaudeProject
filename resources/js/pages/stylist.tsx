import { Container } from '@/components/shop/container';
import { ProductCard } from '@/components/shop/product-card';
import { Button } from '@/components/ui/button';
import ShopLayout from '@/layouts/shop-layout';
import { cn } from '@/lib/utils';
import type { StylistOutfit, StylistTurn } from '@/types/shop';
import { ArrowUp, RotateCcw, Sparkles } from 'lucide-react';
import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from 'react';

const MAX_LENGTH = 1000;
const STORAGE_KEY = 'loom-lane-stylist';

const suggestions = [
    'A warm outfit for a winter walk in the Lakes',
    'Smart-casual for a first date, under £200',
    'What should I pack for a weekend in Edinburgh?',
    'A light linen look for a summer wedding',
];

/** Laravel's CSRF token, from the cookie it sets on every response. */
function xsrfToken(): string {
    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : '';
}

function loadChat(): StylistTurn[] {
    try {
        const saved = sessionStorage.getItem(STORAGE_KEY);
        return saved ? (JSON.parse(saved) as StylistTurn[]) : [];
    } catch {
        return [];
    }
}

function saveChat(turns: StylistTurn[]) {
    try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(turns));
    } catch {
        // Private mode or storage full: the chat still works, it just won't survive a reload.
    }
}

/** The conversation as the server expects it: plain text, with outfits noted by product id. */
function toRequest(turns: StylistTurn[]) {
    return turns
        .filter((turn) => !turn.failed)
        .map((turn) => ({
            role: turn.role,
            content: turn.content,
            ...(turn.outfits?.length ? { outfits: turn.outfits.map((o) => ({ title: o.title, productIds: o.items.map((i) => i.product.id) })) } : {}),
        }))
        .slice(-20);
}

function Outfit({ outfit }: { outfit: StylistOutfit }) {
    return (
        <section aria-label={outfit.title} className="mt-5">
            <h3 className="font-display text-xl">{outfit.title}</h3>
            {outfit.note && <p className="text-muted-foreground mt-1 max-w-2xl text-sm">{outfit.note}</p>}
            <ul className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {outfit.items.map((item) => (
                    <li key={item.product.id}>
                        <ProductCard product={item.product} initialColour={item.colour} />
                        {item.reason && <p className="text-muted-foreground mt-2 text-sm">{item.reason}</p>}
                    </li>
                ))}
            </ul>
        </section>
    );
}

export default function Stylist({ enabled }: { enabled: boolean }) {
    const [turns, setTurns] = useState<StylistTurn[]>(loadChat);
    const [draft, setDraft] = useState('');
    const [pending, setPending] = useState(false);
    const inputRef = useRef<HTMLTextAreaElement>(null);
    const endRef = useRef<HTMLDivElement>(null);

    useEffect(() => saveChat(turns), [turns]);

    useEffect(() => {
        if (turns.length) endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
    }, [turns.length, pending]);

    async function send(text: string, history: StylistTurn[] = turns) {
        const content = text.trim();
        if (!content || pending) return;

        const next: StylistTurn[] = [...history.filter((t) => !t.failed), { role: 'user', content }];
        setTurns(next);
        setDraft('');
        setPending(true);

        try {
            const response = await fetch(route('stylist.messages'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-XSRF-TOKEN': xsrfToken() },
                body: JSON.stringify({ messages: toRequest(next) }),
            });
            const data = await response.json().catch(() => ({}));

            if (response.status === 429) {
                throw new Error('That’s a lot of questions at once. Give it a minute and try again.');
            }
            if (!response.ok && !data.reply) {
                throw new Error(data.message ?? 'Sorry, something went wrong. Please try again.');
            }

            setTurns([...next, { role: 'assistant', content: data.reply, outfits: data.outfits ?? [], failed: !response.ok }]);
        } catch (error) {
            setTurns([
                ...next,
                { role: 'assistant', content: error instanceof Error ? error.message : 'Sorry, something went wrong.', failed: true },
            ]);
        } finally {
            setPending(false);
            inputRef.current?.focus();
        }
    }

    function retry() {
        const lastUser = [...turns].reverse().find((t) => t.role === 'user');
        if (!lastUser) return;
        const index = turns.lastIndexOf(lastUser);
        send(lastUser.content, turns.slice(0, index));
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        send(draft);
    }

    function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
        // Enter sends; Shift+Enter makes a new line.
        if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            send(draft);
        }
    }

    function startAgain() {
        setTurns([]);
        setDraft('');
        inputRef.current?.focus();
    }

    const last = turns[turns.length - 1];

    return (
        <ShopLayout title="Your stylist">
            <Container className="max-w-5xl py-10 sm:py-14">
                <header className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="font-display flex items-center gap-2.5 text-4xl sm:text-5xl">
                            <Sparkles aria-hidden className="text-primary size-8" />
                            Your stylist
                        </h1>
                        <p className="text-muted-foreground mt-3 max-w-xl text-lg">
                            Tell me the occasion, the weather or your budget, and I’ll put an outfit together from what’s in stock.
                        </p>
                    </div>
                    {turns.length > 0 && (
                        <Button variant="ghost" onClick={startAgain} disabled={pending}>
                            <RotateCcw aria-hidden />
                            Start again
                        </Button>
                    )}
                </header>

                {!enabled ? (
                    <p className="bg-muted/60 mt-10 rounded-md border p-5 text-sm" role="status">
                        The stylist isn’t switched on yet. In the meantime, browse the full collection from the menu.
                    </p>
                ) : (
                    <>
                        <div role="log" aria-label="Conversation with the stylist" aria-live="polite" className="mt-10 space-y-8">
                            {turns.map((turn, i) =>
                                turn.role === 'user' ? (
                                    <p
                                        key={i}
                                        className="bg-primary text-primary-foreground ml-auto w-fit max-w-[85%] rounded-md px-4 py-2.5 whitespace-pre-line"
                                    >
                                        <span className="sr-only">You: </span>
                                        {turn.content}
                                    </p>
                                ) : (
                                    <div key={i}>
                                        <p className={cn('flex max-w-2xl gap-2.5', turn.failed && 'text-destructive')}>
                                            <Sparkles aria-hidden className="text-primary mt-1 size-4 shrink-0" />
                                            <span>
                                                <span className="sr-only">Stylist: </span>
                                                {turn.content}
                                            </span>
                                        </p>
                                        {turn.failed && i === turns.length - 1 && (
                                            <Button variant="outline" size="sm" className="mt-3 ml-6" onClick={retry}>
                                                Try again
                                            </Button>
                                        )}
                                        {turn.outfits?.map((outfit) => <Outfit key={outfit.title} outfit={outfit} />)}
                                    </div>
                                ),
                            )}

                            {pending && (
                                <p role="status" className="text-muted-foreground flex items-center gap-2.5 text-sm">
                                    <Sparkles aria-hidden className="text-primary size-4 animate-pulse motion-reduce:animate-none" />
                                    Putting an outfit together…
                                </p>
                            )}
                            <div ref={endRef} />
                        </div>

                        {turns.length === 0 && (
                            <div className="mt-2">
                                <h2 className="text-muted-foreground text-sm">Try asking</h2>
                                <ul className="mt-3 flex flex-wrap gap-2">
                                    {suggestions.map((s) => (
                                        <li key={s}>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => send(s)}
                                                disabled={pending}
                                                className="h-auto py-2 whitespace-normal"
                                            >
                                                {s}
                                            </Button>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        <form onSubmit={submit} className="mt-8">
                            <label htmlFor="stylist-message" className="sr-only">
                                Your message to the stylist
                            </label>
                            <div className="border-input bg-background focus-within:ring-ring flex items-end gap-2 rounded-md border p-2 focus-within:ring-[3px]">
                                <textarea
                                    ref={inputRef}
                                    id="stylist-message"
                                    rows={2}
                                    maxLength={MAX_LENGTH}
                                    value={draft}
                                    onChange={(event) => setDraft(event.target.value)}
                                    onKeyDown={onKeyDown}
                                    placeholder={
                                        last?.role === 'assistant'
                                            ? 'Ask for changes, e.g. “something warmer” or “swap the coat”'
                                            : 'Describe what you need an outfit for'
                                    }
                                    aria-describedby="stylist-hint"
                                    className="placeholder:text-muted-foreground min-h-12 flex-1 resize-none bg-transparent px-2 py-1.5 text-base outline-none"
                                />
                                <Button type="submit" size="icon" aria-label="Send" loading={pending} loadingLabel="Sending" disabled={!draft.trim()}>
                                    <ArrowUp aria-hidden />
                                </Button>
                            </div>
                            <p id="stylist-hint" className="text-muted-foreground mt-2 flex flex-wrap justify-between gap-2 text-xs">
                                <span>Suggestions come from Claude, an AI, using our live stock. Check sizes before you buy.</span>
                                {draft.length > MAX_LENGTH - 100 && (
                                    <span aria-live="polite">
                                        {draft.length}/{MAX_LENGTH}
                                    </span>
                                )}
                            </p>
                        </form>
                    </>
                )}
            </Container>
        </ShopLayout>
    );
}
