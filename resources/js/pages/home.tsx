import { Container } from '@/components/shop/container';
import { type CollectionFigures, CollectionFiguresSection } from '@/components/shop/sections/collection-figures';
import { ComingSoonSection } from '@/components/shop/sections/coming-soon';
import { CrossedRibbons } from '@/components/shop/sections/crossed-ribbons';
import { Hero } from '@/components/shop/sections/hero';
import { NewInGallery, ProductScrollSection } from '@/components/shop/sections/new-in-gallery';
import { type Testimonial, StaggerTestimonials } from '@/components/ui/stagger-testimonials';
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
    /** Real customers' 4–5 star reviews with words. */
    testimonials: Testimonial[];
}

const Divider = () => (
    <Container>
        <hr className="border-border" />
    </Container>
);

export default function Home({ featuredProducts, newIn, comingSoon, launchAlerts, newByDepartment, collection, testimonials }: HomeProps) {
    return (
        <ShopLayout title="Clothes in natural cloth">
            <div className="pb-12 sm:pb-16">
                <Hero products={featuredProducts} />
                <CollectionFiguresSection collection={collection} />
                {/* A bold crossing of two ribbons, in place of a plain divider before New in. */}
                <CrossedRibbons cloths={collection.cloths} />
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

                {/* Shown once there are enough real reviews to fan out; never made up. */}
                {testimonials.length >= 3 && (
                    <>
                        <Divider />
                        <section aria-labelledby="testimonials-heading" className="pt-12 sm:pt-16">
                            <Container className="text-center">
                                <h2 id="testimonials-heading" className="font-display text-3xl leading-tight sm:text-4xl">
                                    What customers say
                                </h2>
                                <p className="text-muted-foreground mt-2">Reviews from people who bought and wore our pieces.</p>
                            </Container>
                            <StaggerTestimonials testimonials={testimonials} />
                        </section>
                    </>
                )}
            </div>
        </ShopLayout>
    );
}
