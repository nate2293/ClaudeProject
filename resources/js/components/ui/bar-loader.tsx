import { cn } from '@/lib/utils';
import { motion, MotionConfig, type Variants } from 'motion/react';

const variants: Variants = {
    initial: { scaleY: 0.5, opacity: 0 },
    animate: {
        scaleY: 1,
        opacity: 1,
        transition: { repeat: Infinity, repeatType: 'mirror', duration: 1, ease: 'circIn' },
    },
};

const sizes = {
    sm: { bar: 'h-4 w-1', gap: 'gap-0.5' },
    md: { bar: 'h-8 w-1.5', gap: 'gap-1' },
    lg: { bar: 'h-12 w-2', gap: 'gap-1' },
};

/**
 * Five bars rising and falling one after another (from a Motion bar loader),
 * in the current text colour. Announces `label` to screen readers.
 */
export function BarLoader({ size = 'md', label = 'Loading', className }: { size?: keyof typeof sizes; label?: string; className?: string }) {
    return (
        <MotionConfig reducedMotion="user">
            <span role="status" className={cn('inline-flex items-center', className)}>
                <span className="sr-only">{label}</span>
                <motion.span
                    aria-hidden
                    transition={{ staggerChildren: 0.25 }}
                    initial="initial"
                    animate="animate"
                    className={cn('flex', sizes[size].gap)}
                >
                    {Array.from({ length: 5 }, (_, i) => (
                        <motion.span key={i} variants={variants} className={cn('block rounded-full bg-current', sizes[size].bar)} />
                    ))}
                </motion.span>
            </span>
        </MotionConfig>
    );
}
