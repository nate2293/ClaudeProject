import { Container } from '@/components/shop/container';
import { EmptyState } from '@/components/shop/empty-state';
import { PageHeader } from '@/components/shop/page-header';
import { ProductGrid } from '@/components/shop/product-grid';
import { Button } from '@/components/ui/button';
import ShopLayout from '@/layouts/shop-layout';
import { plural } from '@/lib/format';
import type { Product } from '@/types/shop';
import { Head, Link } from '@inertiajs/react';
import { Gift } from 'lucide-react';

/** Someone's shared saved items: what they've had their eye on, ready to buy for them (or for yourself). */
export default function SharedList({ fromName, sharedAt, products }: { fromName: string | null; sharedAt: string; products: Product[] }) {
    const title = fromName ? `${fromName}’s saved pieces` : 'Saved pieces';
    const when = new Date(sharedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

    return (
        <ShopLayout title={title}>
            {/* Private lists shouldn't turn up in search engines. */}
            <Head>
                <meta name="robots" content="noindex" />
            </Head>
            <PageHeader
                title={title}
                description={
                    products.length
                        ? `${plural(products.length, 'piece')} ${fromName ? `${fromName} has` : 'someone has'} saved, shared ${when}.`
                        : `Shared ${when}.`
                }
                breadcrumbs={[{ label: 'Home', href: route('home') }, { label: 'Shared list' }]}
            />
            <Container className="py-10 sm:py-14">
                {products.length === 0 ? (
                    <EmptyState
                        icon={Gift}
                        title="These pieces have sold out or gone"
                        description="Nothing on this list is on sale any more. Have a look at what’s new instead."
                        action={
                            <Button asChild>
                                <Link href={route('shop.index', { sort: 'newest' })}>See what’s new</Link>
                            </Button>
                        }
                    />
                ) : (
                    <ProductGrid products={products} />
                )}
            </Container>
        </ShopLayout>
    );
}
