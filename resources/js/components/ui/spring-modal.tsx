import { cn } from '@/lib/utils';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { type LucideIcon, X } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { type ReactNode } from 'react';

interface SpringModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    /** The button that opens it (rendered as the dialog trigger). */
    trigger?: ReactNode;
    title: ReactNode;
    description?: ReactNode;
    icon: LucideIcon;
    /** Shop green for everyday dialogs, the brand brown for ones that need care (e.g. deleting something). */
    tone?: 'primary' | 'brand' | 'plain';
    /** The children lay out the title themselves (it's still read out); no icon badge or centred heading. */
    freeform?: boolean;
    children?: ReactNode;
    className?: string;
}

const tones = {
    plain: 'bg-background text-foreground border',
    primary: 'from-primary to-[color-mix(in_srgb,var(--primary)_65%,black)] text-primary-foreground',
    brand: 'from-brand to-[color-mix(in_srgb,var(--brand)_65%,black)] text-brand-foreground',
};

const iconTones = { primary: 'text-primary', brand: 'text-brand', plain: 'text-primary' };

/**
 * A dialog that springs in from nothing with a little twist, on a gradient
 * card with a big faint icon behind the words. Adapted from a Motion "spring
 * modal" in the shop's colours, on Radix Dialog so focus stays inside it,
 * Escape or a click outside closes it, and screen readers announce it.
 */
export function SpringModal({ open, onOpenChange, trigger, title, description, icon: Icon, tone = 'primary', freeform = false, children, className }: SpringModalProps) {
    return (
        <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
            {trigger && <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger>}
            <MotionConfig reducedMotion="user">
                <AnimatePresence>
                    {open && (
                        <DialogPrimitive.Portal forceMount>
                            <DialogPrimitive.Overlay asChild forceMount>
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="fixed inset-0 z-50 cursor-pointer bg-black/20 backdrop-blur"
                                />
                            </DialogPrimitive.Overlay>
                            <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center overflow-y-auto p-6 sm:p-8">
                                <DialogPrimitive.Content asChild forceMount>
                                    <motion.div
                                        initial={{ scale: 0, rotate: '12.5deg' }}
                                        animate={{ scale: 1, rotate: '0deg' }}
                                        exit={{ scale: 0, rotate: '0deg' }}
                                        className={cn(
                                            'rounded-card pointer-events-auto relative w-full max-w-lg cursor-default overflow-hidden bg-gradient-to-br p-6 shadow-xl outline-none sm:p-8',
                                            tones[tone],
                                            className,
                                        )}
                                    >
                                        <Icon
                                            aria-hidden
                                            strokeWidth={1.25}
                                            className={cn('absolute -top-24 -left-24 z-0 size-[250px] rotate-12', tone === 'plain' ? 'text-primary opacity-[0.06]' : 'opacity-10')}
                                        />
                                        <DialogPrimitive.Close
                                            aria-label="Close"
                                            className="absolute top-4 right-4 z-20 rounded-full p-1.5 opacity-75 transition-opacity hover:opacity-100 focus-visible:ring-2 focus-visible:ring-current focus-visible:outline-none"
                                        >
                                            <X aria-hidden className="size-5" />
                                        </DialogPrimitive.Close>
                                        <div className="relative z-10">
                                            {freeform ? (
                                                <>
                                                    <DialogPrimitive.Title className="sr-only">{title}</DialogPrimitive.Title>
                                                    <DialogPrimitive.Description className="sr-only">{description ?? title}</DialogPrimitive.Description>
                                                </>
                                            ) : (
                                                <>
                                                    <div className={cn('bg-background mx-auto mb-3 grid size-16 place-items-center rounded-full', iconTones[tone])}>
                                                        <Icon aria-hidden className="size-8" strokeWidth={1.75} />
                                                    </div>
                                                    <DialogPrimitive.Title className="font-display mb-2 text-center text-3xl leading-tight">{title}</DialogPrimitive.Title>
                                                    {description ? (
                                                        <DialogPrimitive.Description className="mb-6 text-center opacity-90">{description}</DialogPrimitive.Description>
                                                    ) : (
                                                        <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>
                                                    )}
                                                </>
                                            )}
                                            {children}
                                        </div>
                                    </motion.div>
                                </DialogPrimitive.Content>
                            </div>
                        </DialogPrimitive.Portal>
                    )}
                </AnimatePresence>
            </MotionConfig>
        </DialogPrimitive.Root>
    );
}

/** The two buttons along the bottom: a quiet way back, and the main action on a light button. */
export const springModalButtons = {
    back: 'w-full rounded-md py-2.5 font-semibold transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-current focus-visible:outline-none',
    primary:
        'bg-background w-full rounded-md py-2.5 font-semibold transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-60',
};
