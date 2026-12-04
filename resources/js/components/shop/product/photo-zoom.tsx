import { ProductImage } from '@/components/shop/product-image';
import { cn } from '@/lib/utils';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { type ButtonHTMLAttributes, forwardRef, type PointerEvent, useEffect, useRef, useState } from 'react';

const HOVER_SCALE = 2;
const LIGHTBOX_SCALE = 2.5;

/**
 * A photo that magnifies under the pointer: hover with a mouse and it zooms
 * about twice, following the pointer so the weave and stitching show. Touch
 * screens don't hover, so there it's just the photo (tap opens the lightbox).
 */
export function HoverZoom({ src, alt, swatch, onOpen }: { src?: string | null; alt: string; swatch: string; onOpen?: () => void }) {
    const [origin, setOrigin] = useState<string | null>(null);

    const move = (event: PointerEvent<HTMLDivElement>) => {
        if (event.pointerType !== 'mouse' || !src) return;
        const box = event.currentTarget.getBoundingClientRect();
        setOrigin(`${((event.clientX - box.left) / box.width) * 100}% ${((event.clientY - box.top) / box.height) * 100}%`);
    };

    return (
        <div
            className={cn('h-full w-full overflow-hidden', src && onOpen && 'cursor-zoom-in')}
            onPointerMove={move}
            onPointerLeave={() => setOrigin(null)}
            onClick={onOpen}
        >
            <div
                className="h-full w-full transition-transform duration-200 ease-out motion-reduce:transition-none"
                style={origin ? { transform: `scale(${HOVER_SCALE})`, transformOrigin: origin } : undefined}
            >
                <ProductImage src={src} alt={alt} swatch={swatch} />
            </div>
        </div>
    );
}

/** The round "Enlarge" button over a photo, for keyboard and touch users. */
export function EnlargeButton({ onClick, className }: { onClick: () => void; className?: string }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={cn(
                'bg-background/85 hover:bg-background focus-visible:ring-ring rounded-pill inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium shadow-sm backdrop-blur transition-colors focus-visible:ring-[3px] focus-visible:outline-none',
                className,
            )}
        >
            <ZoomIn aria-hidden className="size-4" />
            Enlarge
        </button>
    );
}

/**
 * Full-screen photos: arrows, ←/→ and swiping move between them; click or
 * tap the photo to zoom in, then move the mouse or drag to look around.
 * Escape, the ✕ or clicking the dark backdrop closes it.
 */
export function Lightbox({
    images,
    alt,
    swatch,
    open,
    index,
    onIndexChange,
    onOpenChange,
}: {
    images: string[];
    alt: string;
    swatch: string;
    open: boolean;
    index: number;
    onIndexChange: (index: number) => void;
    onOpenChange: (open: boolean) => void;
}) {
    const count = images.length;
    const [zoomed, setZoomed] = useState(false);
    const [focus, setFocus] = useState({ x: 50, y: 50 });
    const swipeStart = useRef<{ x: number; y: number } | null>(null);
    const dragged = useRef(false);

    // Each photo starts unzoomed.
    useEffect(() => setZoomed(false), [index, open]);

    const go = (step: number) => count > 1 && onIndexChange((index + step + count) % count);

    const pointTo = (event: PointerEvent<HTMLDivElement>) => {
        const box = event.currentTarget.getBoundingClientRect();
        setFocus({
            x: Math.min(100, Math.max(0, ((event.clientX - box.left) / box.width) * 100)),
            y: Math.min(100, Math.max(0, ((event.clientY - box.top) / box.height) * 100)),
        });
    };

    const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
        swipeStart.current = { x: event.clientX, y: event.clientY };
        dragged.current = false;
    };

    const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
        const start = swipeStart.current;
        if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8) dragged.current = true;
        // Zoomed: the mouse (or a dragging finger) steers which part of the photo is shown.
        if (zoomed && (event.pointerType === 'mouse' || start)) pointTo(event);
    };

    const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
        const start = swipeStart.current;
        swipeStart.current = null;
        if (!start) return;
        const dx = event.clientX - start.x;
        // A sideways swipe while not zoomed moves to the next or previous photo.
        if (!zoomed && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(event.clientY - start.y)) {
            go(dx < 0 ? 1 : -1);
            return;
        }
        if (!dragged.current) {
            pointTo(event);
            setZoomed((was) => !was);
        }
    };

    return (
        <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
            <MotionConfig reducedMotion="user">
                <AnimatePresence>
                    {open && (
                        <DialogPrimitive.Portal forceMount>
                            <DialogPrimitive.Overlay asChild forceMount>
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="fixed inset-0 z-50 bg-black/90"
                                />
                            </DialogPrimitive.Overlay>
                            <DialogPrimitive.Content
                                asChild
                                forceMount
                                onKeyDown={(event) => {
                                    if (event.key === 'ArrowRight') go(1);
                                    if (event.key === 'ArrowLeft') go(-1);
                                }}
                            >
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.96 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.96 }}
                                    transition={{ duration: 0.2 }}
                                    className="fixed inset-0 z-50 flex flex-col text-white outline-none"
                                >
                                    <DialogPrimitive.Title className="sr-only">Photos of {alt}</DialogPrimitive.Title>
                                    <DialogPrimitive.Description className="sr-only">
                                        Photo {index + 1} of {count}. Use the arrow keys to move between photos, and click the photo to zoom.
                                    </DialogPrimitive.Description>

                                    <div className="flex items-center justify-between gap-4 p-4">
                                        <p className="text-sm tabular-nums" aria-live="polite">
                                            {index + 1} / {count}
                                        </p>
                                        <div className="flex items-center gap-2">
                                            <LightboxButton label={zoomed ? 'Zoom out' : 'Zoom in'} onClick={() => setZoomed((was) => !was)}>
                                                {zoomed ? <ZoomOut className="size-5" /> : <ZoomIn className="size-5" />}
                                            </LightboxButton>
                                            <DialogPrimitive.Close asChild>
                                                <LightboxButton label="Close">
                                                    <X className="size-5" />
                                                </LightboxButton>
                                            </DialogPrimitive.Close>
                                        </div>
                                    </div>

                                    <div className="relative min-h-0 flex-1 px-4 pb-4 sm:px-16">
                                        <div
                                            className={cn(
                                                'h-full w-full touch-none overflow-hidden select-none',
                                                zoomed ? 'cursor-zoom-out' : 'cursor-zoom-in',
                                            )}
                                            onPointerDown={onPointerDown}
                                            onPointerMove={onPointerMove}
                                            onPointerUp={onPointerUp}
                                            onPointerCancel={() => (swipeStart.current = null)}
                                        >
                                            <div
                                                className="h-full w-full transition-transform duration-300 ease-out motion-reduce:transition-none [&_img]:object-contain"
                                                style={{
                                                    transform: zoomed ? `scale(${LIGHTBOX_SCALE})` : undefined,
                                                    transformOrigin: `${focus.x}% ${focus.y}%`,
                                                }}
                                            >
                                                <ProductImage
                                                    src={images[index]}
                                                    alt={index === 0 ? alt : `${alt}, photo ${index + 1}`}
                                                    swatch={swatch}
                                                />
                                            </div>
                                        </div>

                                        {count > 1 && (
                                            <>
                                                <LightboxButton
                                                    label="Previous photo"
                                                    onClick={() => go(-1)}
                                                    className="absolute top-1/2 left-4 -translate-y-1/2 sm:left-4"
                                                >
                                                    <ChevronLeft className="size-6" />
                                                </LightboxButton>
                                                <LightboxButton
                                                    label="Next photo"
                                                    onClick={() => go(1)}
                                                    className="absolute top-1/2 right-4 -translate-y-1/2"
                                                >
                                                    <ChevronRight className="size-6" />
                                                </LightboxButton>
                                            </>
                                        )}
                                    </div>
                                </motion.div>
                            </DialogPrimitive.Content>
                        </DialogPrimitive.Portal>
                    )}
                </AnimatePresence>
            </MotionConfig>
        </DialogPrimitive.Root>
    );
}

const LightboxButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { label: string }>(function LightboxButton(
    { label, className, children, ...props },
    ref,
) {
    return (
        <button
            ref={ref}
            type="button"
            aria-label={label}
            title={label}
            className={cn(
                'grid size-11 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none [&_svg]:pointer-events-none',
                className,
            )}
            {...props}
        >
            {children}
        </button>
    );
});
