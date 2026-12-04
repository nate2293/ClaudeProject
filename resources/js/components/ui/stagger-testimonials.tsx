import { ProductImage } from '@/components/shop/product-image';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, Star } from 'lucide-react';
import { motion, MotionConfig } from 'motion/react';
import { useEffect, useState } from 'react';

export interface Testimonial {
    id: number;
    rating: number;
    review: string;
    author: string;
    product: string;
    href: string;
    image: string | null;
    swatch: string;
}

const CARD_SIZE_LG = 365;
const CARD_SIZE_SM = 290;
const BORDER_SIZE = 2;
const CORNER_CLIP = 50;
const CORNER_LINE_LEN = Math.sqrt(CORNER_CLIP * CORNER_CLIP * 2);
const ROTATE_DEG = 2.5;
const STAGGER = 15;
const CENTER_STAGGER = -65;
const SECTION_HEIGHT = 600;

type Slot = Testimonial & { slot: number };

/**
 * Customer reviews as a fanned row of clipped-corner cards: the centre one is
 * lifted in the shop green; click a card (or use the arrows or ←/→) and the
 * row springs round to it. Adapted from a Motion "stagger testimonials" with
 * the shop's colours, the reviewed piece's photo in place of a head shot, and
 * the current quote announced to screen readers.
 */
export function StaggerTestimonials({ testimonials }: { testimonials: Testimonial[] }) {
    const [cardSize, setCardSize] = useState(CARD_SIZE_LG);
    // Each card gets a fresh key when it wraps round, so it springs in from the other end.
    const [cards, setCards] = useState<Slot[]>(() => testimonials.map((t, i) => ({ ...t, slot: i })));
    const [nextSlot, setNextSlot] = useState(testimonials.length);

    useEffect(() => {
        const query = window.matchMedia('(min-width: 640px)');
        const update = () => setCardSize(query.matches ? CARD_SIZE_LG : CARD_SIZE_SM);
        update();
        query.addEventListener('change', update);
        return () => query.removeEventListener('change', update);
    }, []);

    const centre = cards.length % 2 ? (cards.length + 1) / 2 : cards.length / 2;
    const active = cards[centre];

    const move = (steps: number) => {
        if (steps === 0) return;
        const copy = [...cards];
        let slot = nextSlot;
        for (let i = 0; i < Math.abs(steps); i++) {
            if (steps > 0) copy.push({ ...copy.shift()!, slot: slot++ });
            else copy.unshift({ ...copy.pop()!, slot: slot++ });
        }
        setNextSlot(slot);
        setCards(copy);
    };

    return (
        <MotionConfig reducedMotion="user">
            <div
                role="region"
                aria-roledescription="carousel"
                aria-label="What customers say"
                onKeyDown={(event) => {
                    if (event.key === 'ArrowRight') move(1);
                    if (event.key === 'ArrowLeft') move(-1);
                }}
                className="relative w-full overflow-hidden"
                style={{ height: SECTION_HEIGHT }}
            >
                {cards.map((t, idx) => (
                    <Card key={t.slot} testimonial={t} position={idx - centre} cardSize={cardSize} onSelect={move} />
                ))}

                <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-8">
                    {[
                        { step: -1, label: 'Previous review', Icon: ArrowLeft },
                        { step: 1, label: 'Next review', Icon: ArrowRight },
                    ].map(({ step, label, Icon }) => (
                        <button
                            key={label}
                            type="button"
                            onClick={() => move(step)}
                            aria-label={label}
                            className="hover:bg-foreground hover:text-background focus-visible:ring-ring grid size-14 place-content-center transition-colors focus-visible:ring-2 focus-visible:outline-none"
                        >
                            <Icon aria-hidden className="size-7" strokeWidth={1.5} />
                        </button>
                    ))}
                </div>

                <p className="sr-only" aria-live="polite">
                    {active && `${active.author}, ${active.rating} out of 5, on the ${active.product}: ${active.review}`}
                </p>
            </div>
        </MotionConfig>
    );
}

function Card({ testimonial, position, cardSize, onSelect }: { testimonial: Testimonial; position: number; cardSize: number; onSelect: (steps: number) => void }) {
    const isActive = position === 0;
    // Only the centre card and its neighbours are reachable by Tab; the rest are off to the sides.
    const near = Math.abs(position) <= 1;

    return (
        <motion.div
            initial={false}
            onClick={() => onSelect(position)}
            aria-hidden={!near}
            className={cn(
                'border-foreground absolute top-1/2 left-1/2 cursor-pointer p-8 transition-colors duration-500',
                isActive ? 'bg-primary text-primary-foreground z-10' : 'bg-background text-foreground z-0',
            )}
            style={{
                borderWidth: BORDER_SIZE,
                clipPath: `polygon(${CORNER_CLIP}px 0%, calc(100% - ${CORNER_CLIP}px) 0%, 100% ${CORNER_CLIP}px, 100% 100%, calc(100% - ${CORNER_CLIP}px) 100%, ${CORNER_CLIP}px 100%, 0 100%, 0 0)`,
            }}
            animate={{
                width: cardSize,
                height: cardSize,
                x: `calc(-50% + ${position * (cardSize / 1.5)}px)`,
                y: `calc(-50% + ${isActive ? CENTER_STAGGER : position % 2 ? STAGGER : -STAGGER}px)`,
                rotate: isActive ? 0 : position % 2 ? ROTATE_DEG : -ROTATE_DEG,
                boxShadow: isActive ? '0px 8px 0px 4px var(--foreground)' : '0px 0px 0px 0px var(--foreground)',
            }}
            transition={{ type: 'spring', mass: 3, stiffness: 400, damping: 50 }}
        >
            {/* The diagonal edge drawn across the clipped top-right corner. */}
            <span
                aria-hidden
                className="bg-foreground absolute block origin-top-right rotate-45"
                style={{ right: -BORDER_SIZE, top: CORNER_CLIP - BORDER_SIZE, width: CORNER_LINE_LEN, height: BORDER_SIZE }}
            />
            <div className="mb-4 flex items-end gap-3">
                <span className="block h-14 w-12 overflow-hidden" style={{ boxShadow: '3px 3px 0px var(--background)' }}>
                    <ProductImage src={testimonial.image} alt="" swatch={testimonial.swatch} />
                </span>
                <span className="flex gap-0.5 pb-1" aria-label={`${testimonial.rating} out of 5 stars`}>
                    {Array.from({ length: 5 }, (_, i) => (
                        <Star
                            key={i}
                            aria-hidden
                            className={cn('size-4', i < testimonial.rating ? 'fill-current' : 'opacity-30')}
                            strokeWidth={1.5}
                        />
                    ))}
                </span>
            </div>
            <h3 className="line-clamp-6 text-base sm:text-lg">“{testimonial.review}”</h3>
            <p className={cn('absolute right-8 bottom-8 left-8 mt-2 text-sm italic', isActive ? 'text-primary-foreground/80' : 'text-muted-foreground')}>
                – {testimonial.author}, on the{' '}
                <Link
                    href={testimonial.href}
                    tabIndex={near ? undefined : -1}
                    onClick={(event) => event.stopPropagation()}
                    className="underline underline-offset-4 not-italic"
                >
                    {testimonial.product}
                </Link>
            </p>
        </motion.div>
    );
}
