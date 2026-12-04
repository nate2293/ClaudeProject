import { BarLoader } from '@/components/ui/bar-loader';
import { router } from '@inertiajs/react';
import { Lock } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { useEffect, useState } from 'react';

/**
 * "Taking you to secure payment…": covers the page from the moment checkout
 * starts (from the cart page or the mini cart) until the shopper lands on
 * Stripe, so the wait never looks like nothing is happening. If checkout
 * comes back instead (e.g. a stock problem), it lifts again.
 */
export function CheckoutOverlay() {
    const [show, setShow] = useState(false);

    useEffect(() => {
        const stopStart = router.on('start', (event) => {
            const visit = event.detail.visit;
            if (visit.method === 'post' && visit.url.pathname === new URL(route('checkout.store')).pathname) setShow(true);
        });
        // Stripe is a different site, so a successful checkout leaves the page; anything else returns here.
        const stopFinish = router.on('finish', () => setShow(false));
        return () => {
            stopStart();
            stopFinish();
        };
    }, []);

    return (
        <MotionConfig reducedMotion="user">
            <AnimatePresence>
                {show && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="bg-background/90 fixed inset-0 z-[70] grid place-items-center backdrop-blur-md"
                    >
                        <div className="flex flex-col items-center gap-5 px-6 text-center">
                            <BarLoader size="lg" label="Taking you to secure payment" className="text-primary" />
                            <div>
                                <p className="font-display text-2xl">Taking you to secure payment…</p>
                                <p className="text-muted-foreground mt-2 flex items-center justify-center gap-1.5 text-sm">
                                    <Lock aria-hidden className="size-4" />
                                    Payment is handled by Stripe. We never see your card details.
                                </p>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </MotionConfig>
    );
}
