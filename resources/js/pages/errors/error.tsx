import { Container } from '@/components/shop/container';
import { Button } from '@/components/ui/button';
import ShopLayout from '@/layouts/shop-layout';
import { Link } from '@inertiajs/react';
import { motion, MotionConfig } from 'motion/react';

const MESSAGES: Record<number, { title: string; body: string }> = {
    404: {
        title: 'Page not found',
        body: 'The page you’re looking for might have been removed, had its name changed, or is temporarily unavailable.',
    },
    403: {
        title: 'Not available',
        body: 'Sorry, you don’t have access to this page. If you think you should, sign in or get in touch.',
    },
};

/** Shown for missing pages (404) and pages a shopper can't open (403), inside the shop's own header and footer. */
export default function ErrorPage({ status }: { status: number }) {
    const message = MESSAGES[status] ?? MESSAGES[404];
    const rise = (delay: number) => ({
        initial: { opacity: 0, y: 12 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] as const },
    });

    return (
        <ShopLayout title={message.title}>
            <MotionConfig reducedMotion="user">
                <Container className="flex min-h-[60vh] flex-col items-center justify-center py-20 text-center text-sm">
                    <motion.p
                        {...rise(0)}
                        className="text-primary font-display text-8xl font-bold tracking-tight tabular-nums md:text-9xl"
                        aria-hidden
                    >
                        {status}
                    </motion.p>
                    <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: 0.5, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
                        className="bg-primary my-5 h-1 w-16 rounded md:my-7"
                        aria-hidden
                    />
                    <motion.h1 {...rise(0.2)} className="text-foreground text-2xl font-bold md:text-3xl">
                        {message.title}
                    </motion.h1>
                    <motion.p {...rise(0.28)} className="text-muted-foreground mt-4 max-w-md text-sm md:text-base">
                        {message.body}
                    </motion.p>
                    <motion.div {...rise(0.36)} className="mt-6 flex flex-wrap items-center justify-center gap-4">
                        <Button asChild size="lg" className="px-7 active:scale-95">
                            <Link href={route('home')}>Return home</Link>
                        </Button>
                        <Button asChild size="lg" variant="outline" className="px-7 active:scale-95">
                            <Link href={route('pages.contact')}>Contact support</Link>
                        </Button>
                    </motion.div>
                </Container>
            </MotionConfig>
        </ShopLayout>
    );
}
