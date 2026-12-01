import { formatPrice } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Check, Truck } from 'lucide-react';

interface FreeDeliveryProgressProps {
    /** What's in the bag so far, in pence. */
    subtotal: number;
    /** Free delivery from this subtotal, in pence. */
    threshold: number;
    currency?: string;
    className?: string;
}

/**
 * "You're £12 away from free delivery", with a bar that fills as the bag
 * grows. Screen readers get the bar as a progress bar with the same sentence.
 */
export function FreeDeliveryProgress({ subtotal, threshold, currency, className }: FreeDeliveryProgressProps) {
    const remaining = Math.max(threshold - subtotal, 0);
    const percent = threshold > 0 ? Math.min(Math.round((subtotal / threshold) * 100), 100) : 100;
    const unlocked = remaining === 0;
    const message = unlocked ? 'You’ve unlocked free UK delivery.' : `You’re ${formatPrice(remaining, currency)} away from free delivery.`;

    return (
        <div className={cn('text-sm', className)}>
            <p className="flex items-center gap-2">
                {unlocked ? (
                    <Check aria-hidden className="text-primary size-4 shrink-0" />
                ) : (
                    <Truck aria-hidden className="text-muted-foreground size-4 shrink-0" />
                )}
                <span>
                    {unlocked ? (
                        message
                    ) : (
                        <>
                            You’re <strong>{formatPrice(remaining, currency)}</strong> away from free delivery.
                        </>
                    )}
                </span>
            </p>
            <div
                role="progressbar"
                aria-label="Progress towards free delivery"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
                aria-valuetext={message}
                className="bg-border rounded-pill mt-2 h-1.5 overflow-hidden"
            >
                <div
                    className="bg-primary rounded-pill h-full transition-[width] duration-500 motion-reduce:transition-none"
                    style={{ width: `${percent}%` }}
                />
            </div>
        </div>
    );
}
