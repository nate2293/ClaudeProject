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
