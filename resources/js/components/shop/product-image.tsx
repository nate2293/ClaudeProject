import { cn } from '@/lib/utils';
import { useEffect, useRef, useState } from 'react';

interface ProductImageProps {
    src?: string | null;
    alt: string;
    /** Cloth colour shown when there is no photo yet. */
    swatch: string;
    className?: string;
}

/**
 * Renders a product photo, or, until photography exists, a woven cloth sample
 * in the product's colour, so the page shows something true about the product.
 *
 * While a photo downloads, the cloth sample shows with a soft shimmer passing
 * over it; the photo then fades in on top.
 */
export function ProductImage({ src, alt, swatch, className }: ProductImageProps) {
    const img = useRef<HTMLImageElement>(null);
    const [loaded, setLoaded] = useState(false);

    // A photo already in the browser's cache can finish before React attaches onLoad.
    useEffect(() => {
        setLoaded(Boolean(img.current?.complete && img.current.naturalWidth));
    }, [src]);

    if (src) {
        return (
            <span className="relative block h-full w-full">
                {!loaded && <span aria-hidden className="weave image-shimmer absolute inset-0" style={{ backgroundColor: swatch }} />}
                {/* The fade lives on a wrapper, so classes passed in (like a hover zoom's transition) keep working. */}
                <span
                    className={cn(
                        'block h-full w-full transition-opacity duration-500 motion-reduce:transition-none',
                        loaded ? 'opacity-100' : 'opacity-0',
                    )}
                >
                    <img
                        ref={img}
                        src={src}
                        alt={alt}
                        loading="lazy"
                        onLoad={() => setLoaded(true)}
                        onError={() => setLoaded(true)}
                        className={cn('h-full w-full object-cover', className)}
                    />
                </span>
            </span>
        );
    }

    return <div role="img" aria-label={alt} className={cn('weave h-full w-full', className)} style={{ backgroundColor: swatch }} />;
}
