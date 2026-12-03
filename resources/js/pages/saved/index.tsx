import { Container } from '@/components/shop/container';
import { EmptyState } from '@/components/shop/empty-state';
import { PageHeader } from '@/components/shop/page-header';
import { ProductGrid } from '@/components/shop/product-grid';
import { ShareSavedList } from '@/components/shop/share-saved-list';
import { Button } from '@/components/ui/button';
import ShopLayout from '@/layouts/shop-layout';
import { type SharedData } from '@/types';
import type { Product } from '@/types/shop';
import { Link, usePage } from '@inertiajs/react';
import { Heart, Sparkles } from 'lucide-react';

interface SavedItem {
    product: Product;
    /** The AI stylist outfit it was saved with, if any. */
    outfit: string | null;
}

/** Saved items: outfits from the AI stylist first, each under its name, then single pieces. */
export default function SavedItems({ items }: { items: SavedItem[] }) {
    const { auth } = usePage<SharedData>().props;
    const outfits = Object.entries(
        items.reduce<Record<string, Product[]>>((groups, item) => {
            if (item.outfit) (groups[item.outfit] ??= []).push(item.product);
            return groups;
        }, {}),
    );
    const singles = items.filter((item) => !item.outfit).map((item) => item.product);

    return (
        <ShopLayout title="Saved items">
            <PageHeader
                title="Saved items"
                description={
                    items.length
                        ? `${items.length} ${items.length === 1 ? 'piece' : 'pieces'} saved for later.`
                        : 'Tap the heart on anything you like to keep it here.'
                }
                breadcrumbs={[
                    { label: 'Home', href: route('home') },
                    // Saved items is one of the account sections, so signed-in customers see where it sits.
                    ...(auth.user ? [{ label: 'My account', href: route('account.orders') }] : []),
                    { label: 'Saved items' },
                ]}
            />

            <Container className="py-10 sm:py-14">
                {!auth.user && items.length > 0 && (
                    <p className="bg-muted mb-10 rounded-md px-4 py-3 text-sm">
                        These are saved in this browser.{' '}
                        <Link href={route('login')} className="font-medium underline underline-offset-4">
                            Sign in
                        </Link>{' '}
                        to keep them in your account.
                    </p>
                )}

                {items.length === 0 ? (
                    <EmptyState
                        icon={Heart}
                        title="Nothing saved yet"
                        description="Save pieces with the heart, or ask the AI stylist for an outfit and save the whole look."
                        action={
                            <Button asChild>
                                <Link href={route('shop.index')}>Browse the collection</Link>
                            </Button>
                        }
                    />
                ) : (
                    <div className="space-y-14">
                        <ShareSavedList fromName={auth.user?.name.split(' ')[0]} />
                        {outfits.map(([title, products]) => (
                            <section key={title} aria-labelledby={`outfit-${title}`}>
                                <h2 id={`outfit-${title}`} className="font-display mb-6 flex items-center gap-2 text-2xl">
                                    <Sparkles aria-hidden className="text-primary size-5" />
                                    {title}
                                </h2>
                                <ProductGrid products={products} />
                            </section>
                        ))}

                        {singles.length > 0 && (
                            <section aria-labelledby="saved-pieces">
                                {outfits.length > 0 && (
                                    <h2 id="saved-pieces" className="font-display mb-6 text-2xl">
                                        Saved pieces
                                    </h2>
                                )}
                                <ProductGrid products={singles} />
                            </section>
                        )}
                    </div>
                )}
            </Container>
        </ShopLayout>
    );
}
