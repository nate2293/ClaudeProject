import { SteppedProgress } from '@/components/ui/stepped-progress';
import type { AccountOrder } from '@/types/shop';

const LIST_STEPS = ['Confirmed', 'Packed', 'Sent', 'Delivered'];

/** A compact version for the orders list: the four steps, filled up to where the order is. */
export function OrderProgress({ progress }: { progress: AccountOrder['progress'] }) {
    if (progress.tone === 'muted') return null;

    return (
        <SteppedProgress
            size="sm"
            label="Order progress"
            waiting={progress.tone === 'waiting'}
            steps={LIST_STEPS.map((label, i) => ({ label, done: i < progress.step }))}
            className="mt-4"
        />
    );
}

/** On the order page: placed, packed, sent and delivered, each with when it happened. */
export function OrderTimeline({ order }: { order: Pick<AccountOrder, 'progress' | 'timeline'> }) {
    if (order.progress.tone === 'muted') return null;

    return (
        <SteppedProgress
            label="Order progress"
            waiting={order.progress.tone === 'waiting'}
            steps={order.timeline.map((step) => ({
                label: step.label,
                done: step.done,
                detail: step.at && (
                    <time dateTime={step.at}>
                        {new Date(step.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                        <span className="hidden sm:inline">
                            , {new Date(step.at).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' })}
                        </span>
                    </time>
                ),
            }))}
            className="mt-5"
        />
    );
}
