import { Container } from '@/components/shop/container';
import { type CollectionFigures, CollectionFiguresSection } from '@/components/shop/sections/collection-figures';
import { ComingSoonSection } from '@/components/shop/sections/coming-soon';
import { Hero } from '@/components/shop/sections/hero';
import { NewInGallery, ProductScrollSection } from '@/components/shop/sections/new-in-gallery';
import ShopLayout from '@/layouts/shop-layout';
import type { Product } from '@/types/shop';
import { Fragment } from 'react';

interface HomeProps {
    featuredProducts: Product[];
    newIn: Product[];
    comingSoon: Product[];
    /** Ids of the coming-soon pieces this shopper has asked to be told about. */
    launchAlerts: number[];
    /** The newest pieces per department (men's, women's, kids'), only those with enough to show. */
    newByDepartment: { slug: string; title: string; name: string; href: string; products: Product[] }[];
    collection: CollectionFigures;
}

const Divider = () => (
    <Container>
        <hr className="border-border" />
    </Container>
);

export default function Home({ featuredProducts, newIn, comingSoon, launchAlerts, newByDepartment, collection }: HomeProps) {
    return (
        <ShopLayout title="Clothes in natural cloth">
            <div className="pb-12 sm:pb-16">
                <Hero products={featuredProducts} />
                <CollectionFiguresSection collection={collection} />
                <Divider />
                <NewInGallery products={newIn} />
                {comingSoon.length > 0 && (
                    <>
                        <Divider />
                        <ComingSoonSection products={comingSoon} alerted={launchAlerts} />
                    </>
                )}
                {newByDepartment.map((department) => (
                    <Fragment key={department.slug}>
                        <Divider />
                        <ProductScrollSection
                            title={department.title}
                            description={`The latest pieces in ${department.name}.`}
                            products={department.products}
                            action={{ label: `Shop ${department.name}`, href: department.href }}
                        />
                    </Fragment>
                ))}
            </div>
        </ShopLayout>
    );
}
