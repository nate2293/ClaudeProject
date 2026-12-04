import { CatalogueToolbar } from '@/components/shop/catalogue/catalogue-toolbar';
import { Pagination } from '@/components/shop/catalogue/pagination';
import { Container } from '@/components/shop/container';
import { EmptyState } from '@/components/shop/empty-state';
import { PageHeader, type Crumb } from '@/components/shop/page-header';
import { ProductGrid, ProductGridSkeleton } from '@/components/shop/product-grid';
import { Button } from '@/components/ui/button';
import { useGridDensity } from '@/hooks/use-grid-density';
import ShopLayout from '@/layouts/shop-layout';
import type { CatalogueFacets, CatalogueFilters, Category, Paginated, Product } from '@/types/shop';
import { Link, router } from '@inertiajs/react';
import { SearchX } from 'lucide-react';
import { useEffect, useState } from 'react';

interface ShopIndexProps {
    category: Category | null;
    products: Paginated<Product>;
    types: string[];
    colours: CatalogueFacets['colours'];
    sizes: CatalogueFacets['sizes'];
    priceRange: CatalogueFacets['priceRange'];
    filters: CatalogueFilters;
}

function headingFor(category: Category | null, filters: CatalogueFilters) {
    if (category) return { title: category.name, description: category.description };
    if (filters.q) return { title: 'Search results', description: `Showing products matching “${filters.q}”.` };
    if (filters.sale) return { title: 'Sale', description: 'Last chance to buy selected pieces at reduced prices.' };
    if (filters.sort === 'newest') return { title: 'New in', description: 'The latest arrivals across every department.' };

    return { title: 'Shop all', description: 'Our full collection of considered, long-lasting clothing.' };
}

/**
 * True while this listing is reloading (a filter, sort or page change), after
 * a short pause so quick responses don't flash placeholders.
 */
function useListingLoading() {
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        let timer: number | undefined;
        const stopStart = router.on('start', (event) => {
            // Only visits to this same listing, not links away to a product page.
            if (event.detail.visit.url.pathname !== window.location.pathname) return;
            timer = window.setTimeout(() => setLoading(true), 150);
        });
        const stopFinish = router.on('finish', () => {
            window.clearTimeout(timer);
            setLoading(false);
        });
        return () => {
            stopStart();
            stopFinish();
            window.clearTimeout(timer);
        };
    }, []);

    return loading;
}

export default function ShopIndex({ category, products, types, colours, sizes, priceRange, filters }: ShopIndexProps) {
    const [density, setDensity] = useGridDensity();
    const loading = useListingLoading();
    const baseUrl = category ? category.href : route('shop.index');
    const heading = headingFor(category, filters);

    const breadcrumbs: Crumb[] = [{ label: 'Home', href: route('home') }];
    breadcrumbs.push(category ? { label: 'Shop', href: route('shop.index') } : { label: 'Shop' });
    if (category) breadcrumbs.push({ label: category.name });

    return (
        <ShopLayout title={heading.title}>
            <PageHeader title={heading.title} description={heading.description ?? undefined} breadcrumbs={breadcrumbs} />

            <Container className="py-10 sm:py-14">
                <CatalogueToolbar
                    baseUrl={baseUrl}
                    filters={filters}
                    types={types}
                    facets={{ colours, sizes, priceRange }}
                    total={products.meta.total}
                    density={density}
                    onDensityChange={setDensity}
                />

                {loading ? (
                    <ProductGridSkeleton count={Math.min(Math.max(products.data.length, 4), 8)} density={density} />
                ) : products.data.length > 0 ? (
                    <>
                        <ProductGrid products={products.data} density={density} />
                        <Pagination meta={products.meta} links={products.links} />
                    </>
                ) : (
                    <EmptyState
                        icon={SearchX}
                        title="No products found"
                        description="Try removing a filter or searching for something else."
                        action={
                            <Button variant="outline" asChild>
                                <Link href={baseUrl}>Clear all filters</Link>
                            </Button>
                        }
                    />
                )}
            </Container>
        </ShopLayout>
    );
}
