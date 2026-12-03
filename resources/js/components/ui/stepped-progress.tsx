import { cn } from '@/lib/utils';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { type ReactNode } from 'react';

export interface ProgressStep {
    label: string;
    /** Under the label, e.g. when it happened. */
    detail?: ReactNode;
    done: boolean;
}

interface SteppedProgressProps {
    steps: ProgressStep[];
    /** Which step is happening now (it gets the pulse). Defaults to the last one done. */
    current?: number;
    /** A softer, pulsing first step while something is still being confirmed (e.g. a payment). */
    waiting?: boolean;
    size?: 'sm' | 'md';
    label?: string;
    className?: string;
}

/**
 * Numbered steps joined by lines: each number turns into a tick once done,
 * the line to the next step fills in, and the current step has a soft pulse
 * around it. On first show the lines fill one after another. Adapted from a
 * Motion stepped-progress, in the shop's colours.
 */
export function SteppedProgress({ steps, current, waiting = false, size = 'md', label = 'Progress', className }: SteppedProgressProps) {
    const now = current ?? steps.findLastIndex((step) => step.done);
    const circle = size === 'sm' ? 'size-7 text-xs' : 'size-10 text-sm';

    return (
        <MotionConfig reducedMotion="user">
            <ol aria-label={label} className={cn('grid', className)} style={{ gridTemplateColumns: `repeat(${steps.length - 1}, minmax(0, 1fr)) auto` }}>
                {steps.map((step, i) => {
                    const isLast = i === steps.length - 1;
                    const isCurrent = i === now && !waiting;
                    const lineFilled = steps[i + 1]?.done ?? false;

                    return (
                        <li key={step.label} className="min-w-0" aria-current={i === now ? 'step' : undefined}>
                            <div className="flex items-center gap-2">
                                <Marker num={i + 1} done={step.done} pulsing={isCurrent || (waiting && i === 0)} waiting={waiting && i === 0} className={circle} />
                                {!isLast && (
                                    <div aria-hidden className={cn('bg-secondary relative mr-2 h-1 flex-1 rounded-full', size === 'sm' && 'h-0.5')}>
                                        <motion.div
                                            className="bg-primary absolute inset-y-0 left-0 rounded-full"
                                            initial={{ width: 0 }}
                                            animate={{ width: lineFilled ? '100%' : 0 }}
                                            transition={{ ease: 'easeIn', duration: 0.3, delay: i * 0.25 }}
                                        />
                                    </div>
                                )}
                            </div>
                            <div className={cn('pr-2', size === 'sm' ? 'mt-1.5' : 'mt-2.5', isLast && 'pr-0')}>
                                <span className={cn('block leading-tight', size === 'sm' ? 'text-xs' : 'text-sm', step.done ? 'text-foreground font-medium' : 'text-muted-foreground')}>
                                    {step.label}
                                    <span className="sr-only">{step.done ? (i === now ? ' (current step)' : ' (done)') : ' (not yet)'}</span>
                                </span>
                                {step.detail && <span className="text-muted-foreground mt-0.5 block text-xs">{step.detail}</span>}
                            </div>
                        </li>
                    );
                })}
            </ol>
        </MotionConfig>
    );
}

function Marker({ num, done, pulsing, waiting, className }: { num: number; done: boolean; pulsing: boolean; waiting: boolean; className: string }) {
    return (
        <div className="relative shrink-0">
            <div
                aria-hidden
                className={cn(
                    'relative z-10 flex items-center justify-center rounded-full border-2 font-semibold transition-colors duration-300',
                    className,
                    waiting
                        ? 'border-primary/50 bg-primary/30 text-primary-foreground'
                        : done
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border text-muted-foreground bg-background',
                )}
            >
                <AnimatePresence mode="wait" initial={false}>
                    {done ? (
                        <motion.svg
                            key="check"
                            fill="currentColor"
                            viewBox="0 0 16 16"
                            className="size-[1.6em]"
                            initial={{ rotate: 180, opacity: 0 }}
                            animate={{ rotate: 0, opacity: 1 }}
                            exit={{ rotate: -180, opacity: 0 }}
                            transition={{ duration: 0.125 }}
                        >
                            <path d="M10.97 4.97a.75.75 0 0 1 1.07 1.05l-3.99 4.99a.75.75 0 0 1-1.08.02L4.324 8.384a.75.75 0 1 1 1.06-1.06l2.094 2.093 3.473-4.425a.267.267 0 0 1 .02-.022z" />
                        </motion.svg>
                    ) : (
                        <motion.span
                            key="number"
                            initial={{ rotate: 180, opacity: 0 }}
                            animate={{ rotate: 0, opacity: 1 }}
                            exit={{ rotate: -180, opacity: 0 }}
                            transition={{ duration: 0.125 }}
                        >
                            {num}
                        </motion.span>
                    )}
                </AnimatePresence>
            </div>
            {pulsing && <div aria-hidden className="bg-primary/15 absolute -inset-1.5 z-0 rounded-full motion-safe:animate-pulse" />}
        </div>
    );
}

