import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Check, Copy, ImagePlus, MessageSquare, Minus, RotateCcw, Send, X } from 'lucide-react';
import { type FormEvent, type KeyboardEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react';

export interface AiChatMessage {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    /** ms since epoch, shown as a time under the message. */
    at?: number;
    /** Shown in the error colour. */
    error?: boolean;
    /** Extra content under the message, e.g. product cards or a retry button. */
    extra?: ReactNode;
    /** A photo sent with the message (URL or data: URL), shown above its text. */
    image?: string;
}

export interface AiChatFloatingWidgetProps {
    title?: string;
    /** Under the title, e.g. "Online". */
    status?: { label: string; online: boolean };
    /** Icon in the header and on the launcher. */
    icon?: ReactNode;
    /** First message from the assistant, shown before anything is sent (not part of `messages`). */
    greeting?: string;
    messages?: AiChatMessage[];
    /** Quick replies shown above the input. */
    suggestions?: string[];
    /** Show the quick replies only until the first message is sent. */
    suggestionsOnlyAtStart?: boolean;
    /** Called with the text, and the photo when one is attached (see allowImages). */
    onSend?: (text: string, image?: File) => void;
    /** Offer a button to attach a photo to a message. */
    allowImages?: boolean;
    /** Sent when there's a photo but no text. */
    imageOnlyText?: string;
    /** Shows a "Start again" button in the header. */
    onReset?: () => void;
    pending?: boolean;
    pendingLabel?: string;
    placeholder?: string;
    maxLength?: number;
    footerNote?: ReactNode;
    launcherLabel?: string;
    /** Extra classes for the round launcher, e.g. "hidden lg:grid" when something else opens the chat on small screens. */
    launcherClassName?: string;
    /** Controlled open state; leave out to let the widget manage it. */
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    className?: string;
}

const time = (at?: number) => (at ? new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : null);

function CopyButton({ text }: { text: string }) {
    const [copied, setCopied] = useState(false);

    return (
        <button
            type="button"
            onClick={() => {
                navigator.clipboard?.writeText(text).then(() => {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                });
            }}
            aria-label={copied ? 'Copied' : 'Copy message'}
            className="text-muted-foreground hover:text-foreground focus-visible:ring-ring rounded p-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:outline-none [@media(hover:none)]:opacity-100"
        >
            {copied ? <Check aria-hidden className="size-3" /> : <Copy aria-hidden className="size-3" />}
        </button>
    );
}

/**
 * A chat assistant in a floating panel: a round launcher in the corner opens a
 * panel with a header (title, online status, start again, minimise), the
 * conversation, quick replies, an input and a small-print note. Escape or
 * minimise closes it and returns focus to the launcher; the conversation is
 * announced to screen readers as it grows.
 */
export function AiChatFloatingWidget({
    title = 'AI Assistant',
    status = { label: 'Online', online: true },
    icon = <MessageSquare />,
    greeting = 'Hi there! How can I help?',
    messages = [],
    suggestions = [],
    suggestionsOnlyAtStart = false,
    onSend,
    onReset,
    pending = false,
    pendingLabel = 'Thinking…',
    placeholder = 'Type a message…',
    maxLength = 1000,
    footerNote = 'Powered by AI. Responses may not always be accurate.',
    launcherLabel = 'Open chat',
    launcherClassName,
    allowImages = false,
    imageOnlyText = 'What’s this like?',
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    className,
}: AiChatFloatingWidgetProps) {
    const [openState, setOpenState] = useState(defaultOpen);
    const open = openProp ?? openState;
    const [draft, setDraft] = useState('');
    const [attachment, setAttachment] = useState<{ file: File; preview: string } | null>(null);
    const fileRef = useRef<HTMLInputElement>(null);
    const id = useId();
    const launcherRef = useRef<HTMLButtonElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const endRef = useRef<HTMLDivElement>(null);

    const setOpen = (next: boolean) => {
        if (openProp === undefined) setOpenState(next);
        onOpenChange?.(next);
    };

    // Whatever had focus when the chat opened (the launcher, or another button that opens it).
    const openerRef = useRef<HTMLElement | null>(null);

    const close = () => {
        setOpen(false);
        requestAnimationFrame(() => {
            const launcher = launcherRef.current;
            // The launcher may be hidden (e.g. on phones): go back to the opener instead.
            if (launcher && launcher.offsetParent !== null) launcher.focus();
            else openerRef.current?.focus();
        });
    };

    useEffect(() => {
        if (!open) return;
        if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
            openerRef.current = document.activeElement;
        }
        inputRef.current?.focus();
    }, [open]);

    useEffect(() => {
        if (open) endRef.current?.scrollIntoView({ block: 'end' });
    }, [open, messages.length, pending]);

    // Give focus back to the input when a reply arrives.
    useEffect(() => {
        if (open && !pending) inputRef.current?.focus();
    }, [open, pending]);

    const send = (text: string) => {
        if ((!text.trim() && !attachment) || pending) return;
        onSend?.(text.trim() || imageOnlyText, attachment?.file);
        setDraft('');
        clearAttachment();
    };

    const attach = (file: File | undefined) => {
        if (!file) return;
        clearAttachment();
        setAttachment({ file, preview: URL.createObjectURL(file) });
        inputRef.current?.focus();
    };

    const clearAttachment = () => {
        setAttachment((current) => {
            if (current) URL.revokeObjectURL(current.preview);
            return null;
        });
        if (fileRef.current) fileRef.current.value = '';
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        send(draft);
    };

    const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
            event.stopPropagation();
            close();
        }
    };

    const showSuggestions = suggestions.length > 0 && (!suggestionsOnlyAtStart || messages.length === 0);

    return (
        <div className={className}>
            {!open && (
                <button
                    ref={launcherRef}
                    type="button"
                    onClick={() => setOpen(true)}
                    aria-label={launcherLabel}
                    aria-expanded={false}
                    aria-controls={`${id}-panel`}
                    className={cn(
                        'bg-primary text-primary-foreground focus-visible:ring-ring focus-visible:ring-offset-background fixed right-4 bottom-[calc(env(safe-area-inset-bottom)+5.25rem)] z-50 grid size-14 place-items-center rounded-pill shadow-float transition-[scale,background-color] duration-150 hover:bg-[color-mix(in_oklab,var(--primary),black_10%)] focus-visible:ring-[3px] focus-visible:ring-offset-2 focus-visible:outline-none active:scale-95 lg:right-6 lg:bottom-6 [&_svg]:size-6',
                        launcherClassName,
                    )}
                >
                    {icon}
                </button>
            )}

            {open && (
                <div
                    id={`${id}-panel`}
                    role="dialog"
                    aria-labelledby={`${id}-title`}
                    onKeyDown={onKeyDown}
                    className={cn(
                        'bg-card text-card-foreground fixed inset-x-3 top-20 bottom-[calc(env(safe-area-inset-bottom)+5.25rem)] z-50 flex flex-col overflow-hidden rounded-tile border shadow-float',
                        'sm:inset-x-auto sm:top-auto sm:right-4 sm:h-[min(640px,calc(100svh-8rem))] sm:w-[400px] lg:right-6 lg:bottom-6',
                        'animate-in fade-in slide-in-from-bottom-4 duration-200 motion-reduce:animate-none',
                    )}
                >
                    <div className="flex items-center gap-3 border-b px-4 py-3">
                        <div aria-hidden className="bg-muted text-primary flex size-9 items-center justify-center rounded-full [&_svg]:size-4">
                            {icon}
                        </div>
                        <div className="min-w-0 flex-1">
                            <h2 id={`${id}-title`} className="text-sm font-medium">
                                {title}
                            </h2>
                            {status && (
                                <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
                                    <span aria-hidden className={cn('size-1.5 rounded-full', status.online ? 'bg-primary' : 'bg-muted-foreground')} />
                                    {status.label}
                                </p>
                            )}
                        </div>
                        {onReset && messages.length > 0 && (
                            <Button variant="ghost" size="icon" className="size-9" onClick={onReset} disabled={pending} aria-label="Start again">
                                <RotateCcw aria-hidden />
                            </Button>
                        )}
                        <Button variant="ghost" size="icon" className="size-9" onClick={close} aria-label="Minimise chat">
                            <Minus aria-hidden />
                        </Button>
                    </div>

                    {/* aria-busy holds announcements back while a reply streams in, so it's read once, whole. */}
                    <div role="log" aria-live="polite" aria-busy={pending} aria-label="Conversation" className="flex-1 overflow-y-auto overscroll-contain">
                        <div className="flex flex-col gap-4 p-4">
                            {greeting && (
                                <div className="flex flex-col items-start">
                                    <p className="bg-muted max-w-[85%] rounded-md px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap">{greeting}</p>
                                </div>
                            )}

                            {messages.map((message) => (
                                <div key={message.id} className={cn('group flex flex-col', message.role === 'user' ? 'items-end' : 'items-start')}>
                                    <p
                                        className={cn(
                                            'max-w-[85%] rounded-md px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap',
                                            message.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted',
                                            message.error && 'text-destructive',
                                        )}
                                    >
                                        <span className="sr-only">{message.role === 'user' ? 'You: ' : `${title}: `}</span>
                                        {message.image && (
                                            <img src={message.image} alt="Photo you shared" className="mb-2 max-h-40 rounded-sm object-cover" />
                                        )}
                                        {message.content}
                                    </p>
                                    <div className="mt-1 flex items-center gap-1">
                                        {time(message.at) && <span className="text-muted-foreground text-[11px]">{time(message.at)}</span>}
                                        {message.role === 'assistant' && !message.error && <CopyButton text={message.content} />}
                                    </div>
                                    {message.extra && <div className="mt-2 w-full">{message.extra}</div>}
                                </div>
                            ))}

                            {pending && (
                                <p role="status" className="text-muted-foreground flex items-center gap-2 text-sm">
                                    <span aria-hidden className="flex gap-1">
                                        {[0, 150, 300].map((delay) => (
                                            <span
                                                key={delay}
                                                className="bg-muted-foreground size-1.5 animate-bounce rounded-full motion-reduce:animate-none"
                                                style={{ animationDelay: `${delay}ms` }}
                                            />
                                        ))}
                                    </span>
                                    {pendingLabel}
                                </p>
                            )}
                            <div ref={endRef} />
                        </div>
                    </div>

                    {showSuggestions && (
                        <ul aria-label="Suggestions" className="flex gap-1.5 overflow-x-auto px-4 pb-2">
                            {suggestions.map((s) => (
                                <li key={s} className="shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => send(s)}
                                        disabled={pending}
                                        className="text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring rounded-pill border px-3 py-1.5 text-xs transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50"
                                    >
                                        {s}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}

                    {attachment && (
                        <div className="flex items-center gap-2 border-t px-3 pt-2.5">
                            <img src={attachment.preview} alt="Photo to send" className="size-12 rounded-sm object-cover" />
                            <span className="text-muted-foreground flex-1 truncate text-xs">{attachment.file.name}</span>
                            <Button type="button" variant="ghost" size="icon" className="size-8" onClick={clearAttachment} aria-label="Remove photo">
                                <X aria-hidden />
                            </Button>
                        </div>
                    )}

                    <form onSubmit={submit} className="flex items-center gap-2 border-t px-3 py-2.5">
                        {allowImages && (
                            <>
                                <input
                                    ref={fileRef}
                                    type="file"
                                    accept="image/*"
                                    className="sr-only"
                                    tabIndex={-1}
                                    aria-hidden
                                    onChange={(event) => attach(event.target.files?.[0])}
                                />
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="size-10 shrink-0"
                                    onClick={() => fileRef.current?.click()}
                                    disabled={pending}
                                    aria-label="Attach a photo"
                                    title="Find something like a photo"
                                >
                                    <ImagePlus aria-hidden />
                                </Button>
                            </>
                        )}
                        <label htmlFor={`${id}-input`} className="sr-only">
                            Message
                        </label>
                        <input
                            ref={inputRef}
                            id={`${id}-input`}
                            value={draft}
                            onChange={(event) => setDraft(event.target.value)}
                            maxLength={maxLength}
                            placeholder={placeholder}
                            autoComplete="off"
                            enterKeyHint="send"
                            className="placeholder:text-muted-foreground h-10 min-w-0 flex-1 bg-transparent px-1 text-base outline-none sm:text-sm"
                        />
                        <Button type="submit" variant="outline" size="icon" className="size-10" aria-label="Send" disabled={(!draft.trim() && !attachment) || pending}>
                            <Send aria-hidden />
                        </Button>
                    </form>

                    {footerNote && <p className="text-muted-foreground border-t px-4 py-1.5 text-center text-[11px]">{footerNote}</p>}
                </div>
            )}
        </div>
    );
}

export default AiChatFloatingWidget;
