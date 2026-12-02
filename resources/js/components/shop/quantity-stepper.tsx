import { cn } from '@/lib/utils';
import { Minus, Plus } from 'lucide-react';
import { type PointerEvent, useEffect, useRef, useState } from 'react';

/** How long a press is held before it starts repeating, and how often it repeats after that (ms). */
const HOLD_DELAY = 400;
const REPEAT_EVERY = 80;

type Direction = 1 | -1;

interface QuantityStepperProps {
    value: number;
    onChange: (value: number) => void;
    min?: number;
    max: number;
    disabled?: boolean;
    size?: 'sm' | 'default';
    label?: string;
}

/**
 * Plus and minus around a number. Press and hold to keep counting; the digits
 * roll the way you're counting, and the stepper gives a small shake when you
 * push past a limit. Buttons at a limit stay focusable (aria-disabled) so the
 * shake can still tell you why nothing happened.
 */
export function QuantityStepper({ value, onChange, min = 1, max, disabled, size = 'default', label = 'Quantity' }: QuantityStepperProps) {
    const latest = useRef({ value, min, max, onChange });
    latest.current = { value, min, max, onChange };

    const timer = useRef<number>(undefined);
    const [shaking, setShaking] = useState(false);
    const [pressed, setPressed] = useState<Direction | null>(null);

    const stop = () => {
        window.clearTimeout(timer.current);
        timer.current = undefined;
        setPressed(null);
    };

    useEffect(() => stop, []);

    useEffect(() => {
        if (disabled) stop();
    }, [disabled]);

    /** One step; false (and a shake) if that would go past a limit. */
    const step = (direction: Direction): boolean => {
        const { value, min, max, onChange } = latest.current;
        const next = value + direction;
        if (next < min || next > max) {
            setShaking(true);
            return false;
        }
        latest.current.value = next;
        onChange(next);
        return true;
    };

    const press = (direction: Direction) => (event: PointerEvent<HTMLButtonElement>) => {
        if (disabled || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        setPressed(direction);
        if (!step(direction)) return;

        const repeat = () => {
            if (step(direction)) timer.current = window.setTimeout(repeat, REPEAT_EVERY);
        };
        timer.current = window.setTimeout(repeat, HOLD_DELAY);
    };

    const button = (direction: Direction) => {
        const atLimit = direction === 1 ? value >= max : value <= min;

        return (
            <button
                type="button"
                className={cn(
                    'rounded-pill bg-secondary text-secondary-foreground flex touch-manipulation items-center justify-center transition-[background-color,opacity,scale] duration-150 select-none',
                    'hover:bg-accent focus-visible:ring-ring focus-visible:ring-[3px] focus-visible:outline-none disabled:pointer-events-none aria-disabled:opacity-40',
                    pressed === direction && 'scale-90',
                    size === 'sm' ? 'size-8 [@media(pointer:coarse)]:size-10' : 'size-10',
                )}
                onPointerDown={press(direction)}
                onPointerUp={stop}
                onPointerCancel={stop}
                onLostPointerCapture={stop}
                onContextMenu={(event) => event.preventDefault()}
                // Keyboard presses (Enter, Space) arrive as a click with no pointer: one step each.
                onClick={(event) => event.detail === 0 && !disabled && step(direction)}
                disabled={disabled}
                aria-disabled={atLimit || undefined}
                aria-label={direction === 1 ? 'Increase quantity' : 'Decrease quantity'}
            >
                {direction === 1 ? <Plus aria-hidden className="size-4" /> : <Minus aria-hidden className="size-4" />}
            </button>
        );
    };

    return (
        <div
            className={cn('rounded-pill inline-flex items-center gap-1 border p-0.5', disabled && 'opacity-60', shaking && 'stepper-shake')}
            onAnimationEnd={(event) => event.target === event.currentTarget && setShaking(false)}
            role="group"
            aria-label={label}
        >
            {button(-1)}
            <RollingNumber value={value} className={size === 'sm' ? 'min-w-8' : 'min-w-10'} />
            {button(1)}
        </div>
    );
}

/** A number whose changed digits roll in from below when it goes up, from above when it goes down. */
function RollingNumber({ value, className }: { value: number; className?: string }) {
    const [roll, setRoll] = useState({ shown: value, previous: value, direction: 1 as Direction, count: 0 });

    // Derive the roll while rendering, so the new digits animate in the same frame they appear.
    if (value !== roll.shown) {
        setRoll({ shown: value, previous: roll.shown, direction: value > roll.shown ? 1 : -1, count: roll.count + 1 });
    }

    const digits = String(roll.shown).split('').reverse();
    const before = String(roll.previous).split('').reverse();
    const way = roll.direction === 1 ? 'up' : 'down';

    return (
        <span className={cn('relative flex justify-center overflow-hidden py-1 text-sm font-medium tabular-nums', className)}>
            <span aria-hidden className="flex flex-row-reverse">
                {Array.from({ length: Math.max(digits.length, before.length) }, (_, place) => {
                    const now = digits[place];
                    const was = before[place];
                    const changed = roll.count > 0 && now !== was;

                    return (
                        <span key={place} className="relative inline-block">
                            {now !== undefined && (
                                <span key={changed ? roll.count : 'still'} className={cn('inline-block', changed && `stepper-digit-in-${way}`)}>
                                    {now}
                                </span>
                            )}
                            {changed && was !== undefined && (
                                <span key={`was-${roll.count}`} className={cn('absolute inset-0 inline-block', `stepper-digit-out-${way}`)}>
                                    {was}
                                </span>
                            )}
                        </span>
                    );
                })}
            </span>
            <span className="sr-only" aria-live="polite">
                {roll.shown}
            </span>
        </span>
    );
}
