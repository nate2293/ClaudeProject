import ScrollExpand from '@/components/ScrollExpand';
import { DynamicGridGallery } from '@/components/ui/dynamic-grid-gallery';
import { TypewriterHero } from '@/components/ui/typewriter-hero';
import { useIsMobile } from '@/hooks/use-mobile';
import { featureColour } from '@/lib/colour';
import { formatPrice } from '@/lib/format';
import type { Product } from '@/types/shop';
import { useReducedMotion } from 'motion/react';
import { Container } from '../container';

/**
 * The landing page's opening: the gallery of featured pieces, then the
 * typewriter headline and calls to action.
 *
 * On larger screens the gallery sits in React Bits' ScrollExpand: it starts as
 * a rounded window in the middle of the screen with the shop's name over it,
 * and opens up to the full six tiles as the shopper scrolls. Phones (where six
 * tiles won't fit one screen) and reduced-motion users get the gallery as is.
 */
export function Hero({ products }: { products: Product[] }) {
    const isMobile = useIsMobile();
    const reducedMotion = useReducedMotion();
    const expand = products.length > 0 && !isMobile && !reducedMotion;

    const gallery = products.length > 0 && (
        <DynamicGridGallery
            label="Featured pieces"
            items={products.slice(0, 6).map((product) => ({
                id: product.id,
                title: product.name,
                subtitle: formatPrice(product.price),
                href: product.href,
                src: product.image,
                swatch: featureColour(product)?.hex ?? product.swatch,
                alt: product.name,
            }))}
            className="md:h-full"
        />
    );

    return (
        <section aria-labelledby="hero-heading">
            {expand ? (
                <ScrollExpand
                    useWindowScroll
                    media={
                        // Clear of the sticky header at the top, and lined up with the rest of the page.
                        <div className="bg-background absolute inset-0 pt-24 pb-8">
                            <Container className="h-full">{gallery}</Container>
                        </div>
                    }
                    title={<span className="font-display">Loom &amp; Lane</span>}
                    startWidth={42}
                    startHeight={58}
                    startRadius={24}
                    endRadius={0}
                    mediaZoom={1.35}
                    scrollDistance={1.2}
                    holdDistance={0.35}
                    smoothing={0.1}
                    overlayScrim={0}
                />
            ) : (
                gallery && (
                    <Container className="pt-8 sm:pt-12">
                        <div className="md:aspect-[16/9] lg:aspect-[2/1]">{gallery}</div>
                    </Container>
                )
            )}

            <Container>
                <TypewriterHero
                    surface="plain"
                    className={products.length > 0 ? 'border-border mt-10 border-t sm:mt-14' : undefined}
                    headingId="hero-heading"
                    title="Loom & Lane: clothes in natural cloth, made to last"
                    prefix="Clothes made to"
                    words={['last', 'layer', 'be worn', 'be mended']}
                    description="Wool, linen and waxed cotton, cut to be worn for years rather than seasons."
                    announcement={{ label: 'New in', detail: 'See the latest pieces', href: route('shop.index', { sort: 'newest' }) }}
                    primaryAction={{ label: 'Shop the collection', href: route('shop.index') }}
                    secondaryAction={{ label: 'Our story', href: route('pages.about') }}
                />
            </Container>
        </section>
    );
}
