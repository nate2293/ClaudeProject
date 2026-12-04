import { ShimmerBorder } from '@/components/ui/shimmer-border';
import { densityColumns, type GridDensity } from '@/hooks/use-grid-density';
import { cn } from '@/lib/utils';
import type { Product } from '@/types/shop';
import { ProductCard } from './product-card';

export function ProductGrid({ products, density = 'standard' }: { products: Product[]; density?: GridDensity }) {
    return (
        <div className={cn('grid gap-x-4 gap-y-10 lg:gap-x-6', densityColumns[density])}>
            {products.map((product) => (
                <ProductCard key={product.id} product={product} />
            ))}
        </div>
    );
}

/** Shimmering stand-ins for product cards while a new set loads (e.g. after changing a filter). */
export function ProductGridSkeleton({ count = 8, density = 'standard' }: { count?: number; density?: GridDensity }) {
    return (
        <div role="status" aria-label="Loading products" className={cn('grid gap-x-4 gap-y-10 lg:gap-x-6', densityColumns[density])}>
            {Array.from({ length: count }, (_, i) => (
                <div key={i} aria-hidden>
                    <ShimmerBorder always className="rounded-card" innerClassName="rounded-[calc(var(--shape-card)-2px)]">
                        <div className="bg-muted aspect-[3/4] motion-safe:animate-pulse" />
                    </ShimmerBorder>
                    <div className="bg-muted mt-3 h-4 w-3/4 rounded motion-safe:animate-pulse" />
                    <div className="bg-muted mt-2 h-3 w-1/3 rounded motion-safe:animate-pulse" />
                    <div className="mt-4 flex items-center justify-between">
                        <div className="bg-muted h-4 w-12 rounded motion-safe:animate-pulse" />
                        <div className="bg-muted h-9 w-28 rounded-md motion-safe:animate-pulse" />
                    </div>
                </div>
            ))}
        </div>
    );
}
