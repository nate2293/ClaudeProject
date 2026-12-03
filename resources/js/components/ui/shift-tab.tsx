import { cn } from '@/lib/utils';
import { type ButtonHTMLAttributes, forwardRef } from 'react';

/**
 * A "shift highlight" tab: the chosen one sits lifted on a green base; the
 * others tip on hover or focus to show a dark base beneath. Used for the shop
 * filters, the account sections and the FAQ topics.
 */
export const ShiftTab = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { selected: boolean; wrapperClassName?: string }>(
    function ShiftTab({ selected, className, wrapperClassName, ...props }, ref) {
        return (
            <span className={cn('rounded-lg transition-colors', selected ? 'bg-primary' : 'bg-foreground', wrapperClassName)}>
                <button
                    ref={ref}
                    type="button"
                    className={cn(
                        'bg-background focus-visible:ring-ring block w-full origin-top-left rounded-lg border px-3.5 py-2 text-sm font-medium transition-all outline-none focus-visible:ring-2 focus-visible:ring-offset-2 motion-reduce:transition-none',
                        selected
                            ? 'border-primary text-primary -translate-y-1'
                            : 'border-foreground text-foreground hover:-rotate-2 focus-visible:-rotate-2 motion-reduce:hover:rotate-0',
                        className,
                    )}
                    {...props}
                />
            </span>
        );
    },
);
