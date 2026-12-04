import { ProductImage } from '@/components/shop/product-image';
import { cn } from '@/lib/utils';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { type KeyboardEvent, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { EnlargeButton, HoverZoom, Lightbox } from './photo-zoom';

interface ProductGalleryProps {
    /** Photo URLs, main photo first. */
    images: string[];
    /** Describes the product for alt text, e.g. "Wool coat in Camel". */
    alt: string;
    /** Cloth colour shown when there are no photos. */
    swatch: string;
    /** Overlaid on the photos, e.g. a swing tag. */
    children?: ReactNode;
}

/**
 * The product's photos: swipe (or scroll) between them on touch screens, use
 * the arrows, the thumbnails or the arrow keys elsewhere. With one photo it's
 * just the photo; with none, the cloth swatch. Hover magnifies the photo under
 * the pointer; clicking it, tapping it or "Enlarge" opens the full-screen
 * lightbox (see photo-zoom.tsx).
 */
export function ProductGallery({ images, alt, swatch, children }: ProductGalleryProps) {
    const trackRef = useRef<HTMLDivElement>(null);
    const [index, setIndex] = useState(0);
    const [lightbox, setLightbox] = useState(false);
    const count = images.length;
    const zoomable = count > 0;

    const lightboxEl = zoomable && (
        <Lightbox
            images={images}
            alt={alt}
            swatch={swatch}
            open={lightbox}
            index={index}
            onIndexChange={(next) => (count > 1 ? goTo(next) : setIndex(next))}
            onOpenChange={setLightbox}
        />
    );

    const goTo = useCallback(
        (next: number) => {
            const track = trackRef.current;
            if (!track || count === 0) return;
            const target = (next + count) % count;
            track.scrollTo({
                left: target * track.clientWidth,
                behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
            });
            setIndex(target);
        },
        [count],
    );

    // Keep the current photo in step with swiping.
    useEffect(() => {
        const track = trackRef.current;
        if (!track) return;
        const onScroll = () => setIndex(Math.round(track.scrollLeft / Math.max(track.clientWidth, 1)));
        track.addEventListener('scroll', onScroll, { passive: true });
        return () => track.removeEventListener('scroll', onScroll);
    }, []);

    const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'ArrowRight') {
            event.preventDefault();
            goTo(index + 1);
        } else if (event.key === 'ArrowLeft') {
            event.preventDefault();
            goTo(index - 1);
        }
    };

    if (count <= 1) {
        return (
            <div className="bg-muted rounded-card relative aspect-[4/5] overflow-hidden">
                <HoverZoom src={images[0]} alt={alt} swatch={swatch} onOpen={zoomable ? () => setLightbox(true) : undefined} />
                {children}
                {zoomable && <EnlargeButton onClick={() => setLightbox(true)} className="absolute bottom-3 left-3" />}
                {lightboxEl}
            </div>
        );
    }

    return (
        <section aria-roledescription="carousel" aria-label={`Photos of ${alt}`}>
            <div className="bg-muted rounded-card relative aspect-[4/5] overflow-hidden">
                <div
                    ref={trackRef}
                    tabIndex={0}
                    onKeyDown={onKeyDown}
                    aria-live="polite"
                    className="focus-visible:ring-ring flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain outline-none [scrollbar-width:none] focus-visible:ring-[3px] focus-visible:ring-inset [&::-webkit-scrollbar]:hidden"
                >
                    {images.map((src, i) => (
                        <div
                            key={src}
                            role="group"
                            aria-roledescription="slide"
                            aria-label={`Photo ${i + 1} of ${count}`}
                            aria-hidden={i !== index}
                            className="h-full w-full shrink-0 snap-center"
                        >
                            <HoverZoom src={src} alt={i === 0 ? alt : `${alt}, photo ${i + 1}`} swatch={swatch} onOpen={() => setLightbox(true)} />
                        </div>
                    ))}
                </div>
                {children}

                <div className="pointer-events-none absolute inset-x-3 top-1/2 flex -translate-y-1/2 justify-between">
                    {[
                        { label: 'Previous photo', icon: ChevronLeft, step: -1 },
                        { label: 'Next photo', icon: ChevronRight, step: 1 },
                    ].map(({ label, icon: Icon, step }) => (
                        <button
                            key={label}
                            type="button"
                            onClick={() => goTo(index + step)}
                            aria-label={label}
                            className="bg-background/85 hover:bg-background focus-visible:ring-ring rounded-pill pointer-events-auto grid size-10 place-items-center shadow-sm backdrop-blur transition-colors focus-visible:ring-[3px] focus-visible:outline-none"
                        >
                            <Icon aria-hidden className="size-5" />
                        </button>
                    ))}
                </div>

                <EnlargeButton onClick={() => setLightbox(true)} className="absolute bottom-3 left-3" />
                {lightboxEl}

                <p className="bg-background/85 rounded-pill absolute right-3 bottom-3 px-2.5 py-1 text-xs tabular-nums backdrop-blur" aria-hidden>
                    {index + 1} / {count}
                </p>
            </div>

            <ul className="mt-3 flex gap-2 overflow-x-auto" aria-label="Choose a photo">
                {images.map((src, i) => (
                    <li key={src} className="shrink-0">
                        <button
                            type="button"
                            onClick={() => goTo(i)}
                            aria-label={`Show photo ${i + 1} of ${count}`}
                            aria-current={i === index ? 'true' : undefined}
                            className={cn(
                                'rounded-tile focus-visible:ring-ring block size-16 overflow-hidden border-2 transition-colors focus-visible:ring-[3px] focus-visible:outline-none sm:size-20',
                                i === index ? 'border-foreground' : 'border-transparent opacity-75 hover:opacity-100',
                            )}
                        >
                            <ProductImage src={src} alt="" swatch={swatch} />
                        </button>
                    </li>
                ))}
            </ul>
        </section>
    );
}
