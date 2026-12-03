import PulseHeart from '@/components/PulseHeart';
import { cn } from '@/lib/utils';
import { type SharedData } from '@/types';
import { router, usePage } from '@inertiajs/react';
import { Heart } from 'lucide-react';
import { useEffect, useState } from 'react';

interface SaveButtonProps {
    productId: number;
    productName: string;
    /** "overlay" sits on a picture; "inline" sits in a row of controls. */
    variant?: 'overlay' | 'inline';
    className?: string;
}

/**
 * A heart that saves a product to (or removes it from) the visitor's saved
 * items. It fills straight away and settles when the server confirms; a
 * toggle button, so screen readers hear whether it's saved.
 */
export function SaveButton({ productId, productName, variant = 'overlay', className }: SaveButtonProps) {
    const { saved } = usePage<SharedData>().props;
    const isSaved = saved.includes(productId);
    const [optimistic, setOptimistic] = useState(isSaved);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        setOptimistic(isSaved);
    }, [isSaved]);

    const toggle = () => {
        if (busy) return;
        const next = !optimistic;
        setOptimistic(next);
        setBusy(true);
        const options = { preserveScroll: true, preserveState: true, onError: () => setOptimistic(!next), onFinish: () => setBusy(false) };

        if (next) router.post(route('saved.store'), { product_id: productId }, options);
        else router.delete(route('saved.destroy', productId), options);
    };

    // On the product page, React Bits' PulseHeart: the heart shrinks to a dot and swells back in the new state.
    if (variant === 'inline') {
        return (
            <PulseHeart
                liked={optimistic}
                onChange={toggle}
                showCount={false}
                label={optimistic ? `Remove ${productName} from saved items` : `Save ${productName}`}
                size={22}
                corner={999}
                likedColor="var(--brand)"
                idleColor="var(--muted-foreground)"
                pillColor="var(--secondary)"
                textColor="var(--foreground)"
                className={className}
            />
        );
    }

    return (
        <button
            type="button"
            onClick={toggle}
            aria-pressed={optimistic}
            aria-label={optimistic ? `Remove ${productName} from saved items` : `Save ${productName}`}
            title={optimistic ? 'Saved' : 'Save for later'}
            className={cn(
                'focus-visible:ring-ring grid place-items-center transition-[color,background-color,scale] duration-150 focus-visible:ring-[3px] focus-visible:outline-none active:scale-90 motion-reduce:transition-none',
                variant === 'overlay'
                    ? 'bg-background/85 hover:bg-background rounded-pill size-10 shadow-sm backdrop-blur'
                    : 'border-input hover:bg-accent size-12 rounded-md border',
                className,
            )}
        >
            <Heart aria-hidden className={cn('size-5', optimistic && 'fill-brand text-brand')} strokeWidth={1.75} />
        </button>
    );
}
