import { CountUpStats } from '@/components/ui/count-up-stats';
import { type CarouselItem, HoverGreyscaleCarousel } from '@/components/ui/hover-greyscale-carousel';
import { cn } from '@/lib/utils';
import { Briefcase, Droplets, Feather, Gem, Layers, Leaf, Recycle, Scissors, Shirt, Snowflake, Sprout, Wind } from 'lucide-react';
import type { ReactNode } from 'react';

export interface CollectionFigures {
    pieces: number;
    cloths: string[];
    names: { name: string; swatch?: string | null; href?: string }[];
    freeDeliveryOver: number;
    returnDays: number;
}

/** Each cloth's icon and a colour that suggests it, readable on light and dark backgrounds. */
const clothLooks: Record<string, { icon: ReactNode; colour: string }> = {
    'Merino wool': { icon: <Snowflake />, colour: '#b08d57' },
    Lambswool: { icon: <Feather />, colour: '#c09a5b' },
    Cashmere: { icon: <Gem />, colour: '#b07a72' },
    Linen: { icon: <Wind />, colour: '#a08c62' },
    'Organic cotton': { icon: <Leaf />, colour: '#5f9a63' },
    'Waxed cotton': { icon: <Droplets />, colour: '#7d7a40' },
    'Selvedge denim': { icon: <Layers />, colour: '#4a68a8' },
    Flannel: { icon: <Shirt />, colour: '#b0503f' },
    'TENCEL™ lyocell': { icon: <Sprout />, colour: '#3f9a88' },
    Canvas: { icon: <Scissors />, colour: '#a3844f' },
    Leather: { icon: <Briefcase />, colour: '#9a6038' },
    'Recycled nylon': { icon: <Recycle />, colour: '#4a90b5' },
};

/** A thin framed band like the carousel's own lines, for spacing above and below. */
const Spacer = () => <div aria-hidden className="border-border mx-auto h-10 max-w-7xl border-x sm:h-14" />;

/**
 * Delivery and returns, over two drifting rows: the cloths the collection is
 * made from (each a search for it) and the pieces in it (each a link). Point
 * at one and the row stops while the others fade to grey.
 */
export function CollectionFiguresSection({ collection }: { collection: CollectionFigures }) {
    if (collection.pieces === 0) return null;

    const cloths: CarouselItem[] = collection.cloths.map((cloth) => ({
        id: cloth,
        label: cloth,
        mark: clothLooks[cloth]?.icon ?? <Shirt />,
        colour: clothLooks[cloth]?.colour ?? 'var(--primary)',
        href: route('shop.index', { q: cloth.replace('TENCEL™ ', '') }),
    }));
    const pieces: CarouselItem[] = collection.names.map((piece) => ({
        id: piece.href ?? piece.name,
        label: piece.name,
        mark: <span className="ring-foreground/15 block size-3.5 rounded-full ring-1" style={{ backgroundColor: piece.swatch ?? 'var(--muted)' }} />,
        colour: piece.swatch ?? 'var(--muted-foreground)',
        href: piece.href,
    }));

    return (
        <section aria-label="The collection" className="pb-12 sm:pb-16">
            <CountUpStats
                className="pb-12 sm:pb-16"
                heading={
                    <>
                        Clothes in natural cloth, <span className="text-primary">made to last</span>
                    </>
                }
                stats={[
                    { num: collection.pieces, subheading: 'pieces in the collection' },
                    { num: collection.cloths.length, subheading: 'natural cloths, from merino to waxed cotton' },
                    { num: collection.freeDeliveryOver / 100, prefix: '£', subheading: 'and over, free UK delivery' },
                    { num: collection.returnDays, subheading: 'days of free returns' },
                ]}
            />

            <div className="overflow-hidden px-4">
                <Spacer />
            </div>
            {[
                { items: cloths, label: 'Cloths we use', direction: 'left' as const },
                { items: pieces, label: 'Pieces in the collection', direction: 'right' as const },
            ]
                .filter((row) => row.items.length > 0)
                .map((row, i) => (
                    <div key={row.label} className={cn('border-border border-y px-4', i > 0 && '-mt-px')}>
                        <div className="border-border mx-auto max-w-7xl border-x">
                            <HoverGreyscaleCarousel items={row.items} label={row.label} direction={row.direction} />
                        </div>
                    </div>
                ))}
            <div className="overflow-hidden px-4">
                <Spacer />
            </div>
        </section>
    );
}
