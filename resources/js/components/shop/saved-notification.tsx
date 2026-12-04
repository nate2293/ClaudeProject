import { type SharedData } from '@/types';
import { Link, router, usePage } from '@inertiajs/react';
import { Heart, HeartOff, X } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { useEffect, useState } from 'react';

const TTL = 5000;

type Saved = NonNullable<SharedData['flash']['saved']>;

/**
 * The note that pops up when a piece is hearted or un-hearted: a filled or
 * empty heart badge on the corner, what happened, and "View saved items" or
 * "Undo". Springs in from below and lifts away after five seconds (from a
 * Motion stacked notification, in the shop's colours).
 */
export function SavedNotification() {
    const { flash } = usePage<SharedData>().props;
    const [note, setNote] = useState<Saved | null>(null);

    // Each save or removal arrives as a fresh flash (its time makes repeats distinct).
    useEffect(() => {
        if (flash.saved) setNote(flash.saved);
    }, [flash.saved]);

    useEffect(() => {
        if (!note) return;
        const timer = window.setTimeout(() => setNote(null), TTL);
        return () => window.clearTimeout(timer);
    }, [note]);

    const undo = (productId: number) => {
        setNote(null);
        router.post(route('saved.store'), { product_id: productId }, { preserveScroll: true, preserveState: true });
    };

    return (
        <MotionConfig reducedMotion="user">
            <AnimatePresence>
                {note && (
                    <motion.div
                        key={note.at}
                        layout
                        role="status"
                        initial={{ y: 15, scale: 0.9, opacity: 0 }}
                        animate={{ y: 0, scale: 1, opacity: 1 }}
                        exit={{ y: -25, scale: 0.9, opacity: 0 }}
                        transition={{ type: 'spring' }}
                        className="bg-primary text-primary-foreground rounded-tile fixed right-4 bottom-[calc(env(safe-area-inset-bottom)+5.75rem)] left-4 z-[55] flex items-start gap-3 p-4 pl-6 text-sm font-medium shadow-lg sm:left-auto sm:w-80 lg:right-6 lg:bottom-24"
                    >
                        <span className="text-primary bg-background absolute -top-4 -left-4 grid size-9 place-items-center rounded-full shadow">
                            {note.action === 'saved' ? (
                                <Heart aria-hidden className="size-4 fill-current" />
                            ) : (
                                <HeartOff aria-hidden className="size-4" />
                            )}
                        </span>
                        <div className="min-w-0 flex-1">
                            <p>
                                {note.action === 'saved' ? (
                                    <>
                                        <span className="font-semibold">{note.name}</span> saved
                                    </>
                                ) : (
                                    <>
                                        <span className="font-semibold">{note.name}</span> removed from your saved items
                                    </>
                                )}
                            </p>
                            {note.action === 'saved' ? (
                                <Link
                                    href={route('saved.index')}
                                    className="mt-1 inline-block text-xs underline underline-offset-4 opacity-90 hover:opacity-100"
                                >
                                    View saved items
                                </Link>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => undo(note.productId)}
                                    className="mt-1 text-xs underline underline-offset-4 opacity-90 hover:opacity-100"
                                >
                                    Undo
                                </button>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={() => setNote(null)}
                            aria-label="Dismiss"
                            className="mt-0.5 ml-auto opacity-80 hover:opacity-100"
                        >
                            <X aria-hidden className="size-4" />
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>
        </MotionConfig>
    );
}
