import { InfoPage } from '@/components/shop/info-page';
import { type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';

export default function Contact() {
    const { email } = usePage<SharedData>().props.shop.business;

    return (
        <InfoPage
            title="Contact us"
            description="We’re a small team and we’re happy to help."
            sections={[
                {
                    heading: 'Quick answers',
                    body: (
                        <p>
                            Delivery times, returns, sizing and more are in our <Link href={route('pages.faq')}>Help &amp; FAQs</Link>.
                        </p>
                    ),
                },
                {
                    heading: 'Customer care',
                    body: (
                        <>
                            {email && (
                                <p>
                                    Email: <a href={`mailto:${email}`}>{email}</a>
                                </p>
                            )}
                            <p>Phone: 020 7946 0321</p>
                            <p>Monday to Friday, 9am–5pm. We aim to reply to every email within one working day.</p>
                        </>
                    ),
                },
                {
                    heading: 'About an order',
                    body: <p>Please include your order reference (it starts with “LL-”) so we can help you faster.</p>,
                },
                {
                    heading: 'Studio',
                    body: (
                        <address className="not-italic">
                            Loom &amp; Lane
                            <br />
                            12 Example Yard
                            <br />
                            London E2 0AA
                        </address>
                    ),
                },
            ]}
            footnote="Sample contact details: replace with your real business information before launch."
        />
    );
}
