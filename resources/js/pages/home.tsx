import { Container } from '@/components/shop/container';
import { type CollectionFigures, CollectionFiguresSection } from '@/components/shop/sections/collection-figures';
import { ComingSoonSection } from '@/components/shop/sections/coming-soon';
import { Hero } from '@/components/shop/sections/hero';
import { NewInGallery } from '@/components/shop/sections/new-in-gallery';
import ShopLayout from '@/layouts/shop-layout';
import type { Product } from '@/types/shop';

interface HomeProps {
    featuredProducts: Product[];
    newIn: Product[];
    comingSoon: Product[];
    collection: CollectionFigures;
}

export default function Home({ featuredProducts, newIn, comingSoon, collection }: HomeProps) {
    return (
        <ShopLayout title="Clothes in natural cloth">
            <div className="pb-12 sm:pb-16">
                <Hero products={featuredProducts} />
                <CollectionFiguresSection collection={collection} />
                <Container>
                    <hr className="border-border" />
                </Container>
                <NewInGallery products={newIn} />
                <ComingSoonSection products={comingSoon} />
            </div>
        </ShopLayout>
    );
}
