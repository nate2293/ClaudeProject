import { cn } from '@/lib/utils';
import { motion } from 'motion/react';
import { type ReactNode } from 'react';

/**
 * A card edged with a gradient that sweeps round and round (from a Motion
 * shimmer border card). `always` keeps it running, e.g. for loading
 * placeholders; otherwise it shows on hover. Reduced motion hides the sweep.
 */
export function ShimmerBorder({ children, always = false, className, innerClassName }: { children: ReactNode; always?: boolean; className?: string; innerClassName?: string }) {
    return (
        <div className={cn('group/shimmer bg-border relative overflow-hidden p-0.5', className)}>
            <div className={cn('bg-background relative z-10 h-full overflow-hidden', innerClassName)}>{children}</div>
            <motion.div
                aria-hidden
                initial={{ rotate: '0deg' }}
                animate={{ rotate: '360deg' }}
                style={{ scale: 1.75 }}
                transition={{ repeat: Infinity, duration: 3.5, ease: 'linear' }}
                className={cn(
                    'from-primary/70 via-primary/0 to-primary/70 absolute inset-0 z-0 bg-gradient-to-br transition-opacity duration-500 motion-reduce:hidden',
                    always ? 'opacity-100' : 'opacity-0 group-hover/shimmer:opacity-100',
                )}
            />
        </div>
    );
}
