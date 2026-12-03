import { formatPrice } from '@/lib/format';
import { Link } from '@inertiajs/react';
import { type ReactNode } from 'react';

export interface Faq {
    question: string;
    answer: ReactNode;
}

export interface FaqTopic {
    id: 'delivery' | 'returns' | 'sizing' | 'account' | 'pieces';
    title: string;
    questions: Faq[];
}

interface ShopFacts {
    freeShippingThreshold: number;
    standardShippingRate: number;
    returnDays: number;
    promotionCodes: boolean;
    stylistEnabled: boolean;
}

const A = ({ href, children }: { href: string; children: ReactNode }) => <Link href={href}>{children}</Link>;

/** The shop's common questions, by topic. Figures come from the shop's settings so they never go out of date. */
export function faqTopics(shop: ShopFacts): FaqTopic[] {
    const free = formatPrice(shop.freeShippingThreshold);

    return [
        {
            id: 'delivery',
            title: 'Orders & delivery',
            questions: [
                {
                    question: 'How much is delivery?',
                    answer: (
                        <>
                            Standard UK delivery is {formatPrice(shop.standardShippingRate)}, and free on orders over {free}.
                        </>
                    ),
                },
                {
                    question: 'When will my order arrive?',
                    answer: 'Orders placed before 1pm on a working day leave us the same day, and standard delivery takes 2–4 working days.',
                },
                {
                    question: 'How do I track my order?',
                    answer: (
                        <>
                            We email you a tracking link when your parcel leaves us. If you have an account,{' '}
                            <A href={route('account.orders')}>My orders</A> shows each step, from placed to delivered, with the courier’s tracking
                            link.
                        </>
                    ),
                },
                { question: 'Do you deliver outside the UK?', answer: 'Not yet: we deliver to UK addresses only for now.' },
                {
                    question: 'Do I need an account to order?',
                    answer: 'No, you can check out as a guest. With an account you can follow your orders, start returns online and keep your saved items.',
                },
            ],
        },
        {
            id: 'returns',
            title: 'Returns',
            questions: [
                {
                    question: 'What’s your returns policy?',
                    answer: `Return anything unworn, with its tags, within ${shop.returnDays} days of delivery for a full refund. Returns are free.`,
                },
                {
                    question: 'How do I start a return?',
                    answer: (
                        <>
                            Signed in, open the order in <A href={route('account.orders')}>My orders</A> and choose <strong>Return items</strong>.
                            Pack the pieces with your order reference (it starts with “LL-”) and send them with the prepaid label from your parcel.
                            Checked out as a guest? <A href={route('pages.contact')}>Get in touch</A> with your order reference.
                        </>
                    ),
                },
                {
                    question: 'When will I get my refund?',
                    answer: 'Within 5 working days of your return reaching us, to the card or account you paid with.',
                },
                {
                    question: 'Can I swap for a different size?',
                    answer: (
                        <>
                            Return the piece and order the size you need, or <A href={route('pages.contact')}>contact us</A> and we’ll help.
                        </>
                    ),
                },
            ],
        },
        {
            id: 'sizing',
            title: 'Sizing & care',
            questions: [
                {
                    question: 'How do I find my size?',
                    answer: (
                        <>
                            Our <A href={route('pages.size-guide')}>size guide</A> has charts for clothing, kids and shoes. Type your measurements
                            into Find my size and it picks the size for you.
                        </>
                    ),
                },
                {
                    question: 'I’m between sizes. Which should I choose?',
                    answer: 'Our knitwear and outerwear are cut relaxed, so size down for a closer fit. For children and shoes, size up.',
                },
                {
                    question: 'How do I look after my pieces?',
                    answer: 'Each product page lists its cloth under Materials & care. Most pieces are happiest with a cool wash or dry clean, dried flat in the shade.',
                },
                {
                    question: 'A size I want has sold out.',
                    answer: 'Choose it on the product page and ask us to email you when it’s back. We’ll send one email as soon as it returns.',
                },
            ],
        },
        {
            id: 'account',
            title: 'Account & payment',
            questions: [
                {
                    question: 'How can I pay?',
                    answer: 'Payment is taken on Stripe’s secure checkout. We never see or store your card details.',
                },
                ...(shop.promotionCodes
                    ? [{ question: 'Can I use a promotion code?', answer: 'Yes: enter it on the payment page at checkout.' }]
                    : []),
                {
                    question: 'How do I sign in?',
                    answer: 'With your email and password, or with Google. Anything you saved before signing in moves into your account.',
                },
                {
                    question: 'How do I change my details or delete my account?',
                    answer: (
                        <>
                            Go to <A href={route('profile.edit')}>My details</A>. You can update your name and email there, or delete your account for
                            good.
                        </>
                    ),
                },
            ],
        },
        {
            id: 'pieces',
            title: 'Our pieces',
            questions: [
                {
                    question: 'What does “Coming soon” mean?',
                    answer: 'These pieces have a launch date. Ring the bell on one and we’ll email you the day it goes on sale, or add the launch to your calendar.',
                },
                {
                    question: 'Can I share my saved items?',
                    answer: (
                        <>
                            Yes: on <A href={route('saved.index')}>Saved items</A>, choose <strong>Share your list</strong> to make a link anyone can
                            open. It’s handy for gift hints.
                        </>
                    ),
                },
                {
                    question: 'What cloths do you use?',
                    answer: 'Natural cloth made to last: wool, linen, waxed cotton and more. Each product page names its cloth.',
                },
                ...(shop.stylistEnabled
                    ? [
                          {
                              question: 'What is the AI stylist?',
                              answer: 'A chat that suggests outfits from our collection. Tap the sparkle button, describe what you need, and add what you like to your cart.',
                          },
                      ]
                    : []),
            ],
        },
    ];
}
