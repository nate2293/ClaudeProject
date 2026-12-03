import { Container } from '@/components/shop/container';
import { FaqTabs } from '@/components/shop/faq';
import { Breadcrumbs } from '@/components/shop/page-header';
import { Button } from '@/components/ui/button';
import { faqTopics } from '@/data/faqs';
import ShopLayout from '@/layouts/shop-layout';
import { type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';

/** Help & FAQs: common questions by topic, with a way to reach us when the answer isn't here. */
export default function FaqPage() {
    const { shop } = usePage<SharedData>().props;
    const topics = faqTopics(shop);
    // ?topic=returns opens on that topic, e.g. from the returns page.
    const asked = new URLSearchParams(typeof location !== 'undefined' ? location.search : '').get('topic');
    const initial = topics.find((t) => t.id === asked)?.id;

    return (
        <ShopLayout title="Help & FAQs">
            <section className="relative overflow-hidden">
                {/* A soft glow behind the heading. */}
                <span
                    aria-hidden
                    className="bg-primary/15 absolute -top-[350px] left-1/2 z-0 h-[500px] w-[600px] -translate-x-1/2 rounded-full blur-3xl"
                />
                <Container className="relative z-10 py-10 sm:py-14">
                    <Breadcrumbs items={[{ label: 'Home', href: route('home') }, { label: 'Help & FAQs' }]} />
                    <div className="mt-8 flex flex-col items-center text-center">
                        <p className="text-primary mb-4 font-medium">Let’s answer some questions</p>
                        <h1 className="font-display mb-10 text-4xl sm:text-5xl">FAQs</h1>
                    </div>
                    <FaqTabs topics={topics} initial={initial} />

                    <div className="rounded-tile mx-auto mt-14 max-w-3xl border p-6 text-center sm:p-8">
                        <h2 className="font-display text-2xl">Still need help?</h2>
                        <p className="text-muted-foreground mt-2">We reply to every email within one working day, Monday to Friday.</p>
                        <Button asChild className="mt-5">
                            <Link href={route('pages.contact')}>Contact us</Link>
                        </Button>
                    </div>
                </Container>
            </section>
        </ShopLayout>
    );
}
