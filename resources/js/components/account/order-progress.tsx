import { cn } from '@/lib/utils';
import type { AccountOrder } from '@/types/shop';
import { Check, House, Package, Receipt, Truck } from 'lucide-react';

const ICONS = { placed: Receipt, packed: Package, shipped: Truck, delivered: House };

const when = (iso: string) =>
    new Date(iso).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

const STEP_LABELS = ['Confirmed', 'Packed', 'Sent', 'Delivered'];

/** A compact bar for the orders list: four segments that fill as the order is confirmed, packed, sent and delivered. */
export function OrderProgress({ progress }: { progress: AccountOrder['progress'] }) {
    if (progress.tone === 'muted') return null;

    return (
        <div className="mt-4">
            <div className="grid grid-cols-4 gap-1" aria-hidden>
                {STEP_LABELS.map((label, i) => (
                    <span
                        key={label}
                        className={cn(
                            'h-1.5',
                            i < progress.step ? (progress.tone === 'done' ? 'bg-primary' : 'bg-primary/80') : 'bg-secondary',
                            progress.tone === 'waiting' && i === 0 && 'bg-primary/30 motion-safe:animate-pulse',
                        )}
                    />
                ))}
            </div>
            <ol className="text-muted-foreground mt-2 grid grid-cols-4 text-xs">
                {STEP_LABELS.map((label, i) => (
                    <li key={label} className={cn(i === 3 && 'text-right', i < progress.step && 'text-foreground font-medium')}>
                        {label}
                        {i < progress.step && <span className="sr-only"> (done)</span>}
                    </li>
                ))}
            </ol>
        </div>
    );
}

/**
 * The order's journey: placed, packed, sent, delivered. Each step shows when
 * it happened; the line between steps fills as the order moves along. Across
 * the panel on wider screens, down it on phones.
 */
export function OrderTimeline({ order }: { order: Pick<AccountOrder, 'progress' | 'timeline'> }) {
    if (order.progress.tone === 'muted') return null;
    const waiting = order.progress.tone === 'waiting';
    const current = order.timeline.findLastIndex((step) => step.done);

    return (
        <ol aria-label="Order progress" className="mt-5 grid gap-0 sm:grid-cols-4">
            {order.timeline.map((step, i) => {
                const Icon = step.done ? (i === current && step.key !== 'delivered' ? ICONS[step.key] : Check) : ICONS[step.key];
                const isCurrent = i === current;
                const lineDone = i < current;
                return (
                    <li
                        key={step.key}
                        className="relative flex gap-3 pb-5 last:pb-0 sm:flex-col sm:gap-2 sm:pb-0"
                        aria-current={isCurrent ? 'step' : undefined}
                    >
                        {/* Connector to the next step: down on phones, across on wider screens. */}
                        {i < order.timeline.length - 1 && (
                            <span
                                aria-hidden
                                className={cn(
                                    'absolute top-9 bottom-0 left-[1.0625rem] w-0.5 sm:top-[1.0625rem] sm:right-0 sm:bottom-auto sm:left-9 sm:h-0.5 sm:w-auto',
                                    lineDone ? 'bg-primary' : 'bg-secondary',
                                )}
                            />
                        )}
                        <span
                            className={cn(
                                'relative z-10 grid size-9 shrink-0 place-items-center rounded-full border-2',
                                step.done
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : 'border-secondary bg-background text-muted-foreground',
                                isCurrent && !waiting && step.key !== 'delivered' && 'ring-primary/25 ring-4',
                                waiting && i === 0 && 'border-primary/40 bg-primary/30 motion-safe:animate-pulse',
                            )}
                        >
                            <Icon aria-hidden className="size-4" />
                        </span>
                        <span className="min-w-0 sm:pr-3">
                            <span className={cn('block text-sm', step.done ? 'text-foreground font-medium' : 'text-muted-foreground')}>
                                {step.label}
                                <span className="sr-only">{step.done ? (isCurrent ? ' (current step)' : ' (done)') : ' (not yet)'}</span>
                            </span>
                            {step.at && (
                                <time dateTime={step.at} className="text-muted-foreground block text-xs">
                                    {when(step.at)}
                                </time>
                            )}
                        </span>
                    </li>
                );
            })}
        </ol>
    );
}
