import DecryptedText from '@/components/ui/decrypted-text';
import { ScrollHorizontal } from '@/components/ui/scroll-horizontal';
import { formatPrice } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Product } from '@/types/shop';
import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { type CSSProperties, type ReactNode } from 'react';
import { Container } from '../container';
import { ProductImage } from '../product-image';

export const cardClass =
    'group rounded-tile bg-secondary relative block aspect-[4/5] w-[min(72vw,22rem,calc((100svh-17rem)*0.8))] shrink-0 overflow-hidden lg:w-[min(25rem,calc((100svh-17rem)*0.8))]';

/** The newest pieces, pinned to the screen and slid sideways as the shopper scrolls. */
export function NewInGallery({ products }: { products: Product[] }) {
    if (products.length < 3) return null;

    return (
        <ScrollHorizontal
            label="New in"
            trackClassName="gap-4 px-4 sm:gap-6 sm:px-6 lg:px-[max(2rem,calc((100%-80rem)/2+2rem))]"
            header={
                <Container className="mb-8 flex items-end justify-between gap-6">
                    <div>
                        <h2 className="font-display text-3xl leading-tight sm:text-4xl">
                            {/* Decodes as it scrolls into view, and scrambles near the cursor after that. */}
                            <DecryptedText
                                text="New in"
                                animateOn="inViewHover"
                                sequential
                                revealDirection="start"
                                speed={60}
                                maxIterations={10}
                                hoverRadius={100}
                                scrambleColor="var(--brand)"
                                characters="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"
                            />
                        </h2>
                        <p className="text-muted-foreground mt-2">The latest pieces in the collection.</p>
                    </div>
                    <Link
                        href={route('shop.index', { sort: 'newest' })}
                        className="shrink-0 text-sm font-medium underline decoration-1 underline-offset-4 hover:decoration-2"
                    >
                        Shop all new
                    </Link>
                </Container>
            }
        >
            {products.map((product, index) => (
                <NewInCard key={product.id} product={product} number={index + 1} />
            ))}
        </ScrollHorizontal>
    );
}

/** The photo with the piece's colour pooling at the bottom and a shade so the words always read. */
export function CardArt({ product, children }: { product: Product; children: ReactNode }) {
    return (
        <>
            <ProductImage
                src={product.image}
                alt=""
                swatch={product.swatch}
                className="transition-[scale] duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none"
            />
            <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_55%,var(--tint))] mix-blend-multiply" />
            <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_45%,rgb(0_0_0/0.6))]" />
            <div className="absolute inset-x-6 bottom-6 text-white">{children}</div>
        </>
    );
}

export const tint = (product: Product) => ({ '--tint': product.colours[0]?.hex ?? product.swatch }) as CSSProperties;

function NewInCard({ product, number }: { product: Product; number: number }) {
    return (
        <Link
            href={product.href}
            className={cn(cardClass, 'focus-visible:ring-ring focus-visible:ring-[3px] focus-visible:outline-none')}
            style={tint(product)}
        >
            <CardArt product={product}>
                <span className="mb-2 block font-mono text-xs tracking-widest text-white/75">{String(number).padStart(2, '0')}</span>
                <h3 className="font-display text-2xl leading-tight font-semibold">{product.name}</h3>
                <p className="mt-2 flex items-center gap-2 text-sm text-white/85">
                    {formatPrice(product.price)}
                    <ArrowRight
                        aria-hidden
                        className="size-4 -translate-x-1 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100"
                    />
                </p>
            </CardArt>
        </Link>
    );
}
