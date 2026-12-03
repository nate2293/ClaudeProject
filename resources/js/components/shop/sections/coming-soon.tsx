import BellToggle from '@/components/BellToggle';
import { formatPrice } from '@/lib/format';
import { type SharedData } from '@/types';
import type { Product } from '@/types/shop';
import { router, useForm, usePage } from '@inertiajs/react';
import { type FormEvent, useEffect, useId, useState } from 'react';
import { AddToCalendar, LaunchCountdown } from '../launch-countdown';
import { CardArt, cardClass, ProductScrollSection, tint } from './new-in-gallery';

/** Pieces with a launch date still to come, in the same sideways-scrolling row as New in. */
export function ComingSoonSection({ products, alerted }: { products: Product[]; alerted: number[] }) {
    return (
        <ProductScrollSection
            title="Coming soon"
            description="Pieces landing shortly. Ring the bell and we’ll email you the day they go on sale."
            products={products}
            minimum={1}
            renderCard={(product) => <ComingSoonCard product={product} alerted={alerted.includes(product.id)} />}
        />
    );
}

const launchDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
const launchTime = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' });

// A keyboard focus ring that follows the bell's visible pill (the button clips itself as its label changes,
// which would cut off an ordinary outline): dark then white, so it shows on any photo.
const bellFocus =
    'has-[:focus-visible]:[filter:drop-shadow(2px_0_0_#171717)_drop-shadow(-2px_0_0_#171717)_drop-shadow(0_2px_0_#171717)_drop-shadow(0_-2px_0_#171717)_drop-shadow(2px_0_0_white)_drop-shadow(-2px_0_0_white)_drop-shadow(0_2px_0_white)_drop-shadow(0_-2px_0_white)]';

/**
 * A piece that isn't on sale yet: when it lands, and React Bits' BellToggle to
 * ask for an email on the day. Signed-in shoppers switch it on in one click
 * with their account email; guests type theirs first. Switching it off stops the alert.
 */
function ComingSoonCard({ product, alerted }: { product: Product; alerted: boolean }) {
    const { auth } = usePage<SharedData>().props;
    const [on, setOn] = useState(alerted);
    const [asking, setAsking] = useState(false);
    const inputId = useId();
    const { data, setData, post, processing, errors } = useForm({ product_id: product.id, email: auth.user?.email ?? '' });

    // The server's word wins once the page props catch up.
    useEffect(() => setOn(alerted), [alerted]);

    const options = { preserveScroll: true, preserveState: true };

    const signUp = (event?: FormEvent) => {
        event?.preventDefault();
        setOn(true);
        setAsking(false);
        post(route('launch-alerts.store'), {
            ...options,
            onError: () => {
                setOn(false);
                if (!auth.user) setAsking(true);
            },
        });
    };

    const ring = (next: boolean) => {
        if (!next) {
            setOn(false);
            router.delete(route('launch-alerts.cancel', product.id), { ...options, onError: () => setOn(true) });
        } else if (auth.user) {
            signUp();
        } else {
            setAsking((open) => !open);
        }
    };

    return (
        <article className={cardClass} style={tint(product)} aria-label={product.name}>
            <CardArt product={product}>
                {product.launchesAt && (
                    <span className="rounded-pill mb-3 inline-block bg-white/90 px-2.5 py-1 text-xs font-medium text-neutral-900">
                        Coming {launchDate(product.launchesAt)}, {launchTime(product.launchesAt)}
                    </span>
                )}
                <h3 className="font-display text-2xl leading-tight font-semibold">{product.name}</h3>
                <p className="mt-1 text-sm text-white/85">{formatPrice(product.price)}</p>

                {product.launchesAt && <LaunchCountdown launchesAt={product.launchesAt} className="mt-3" />}

                <div className="mt-4">
                    <div className="flex items-center gap-2">
                        <BellToggle
                            pressed={on}
                            onChange={ring}
                            label={`Email me when ${product.name} goes on sale`}
                            offLabel="Notify me"
                            onLabel="We’ll email you"
                            size="sm"
                            badge={false}
                            color="#171717"
                            background="rgb(255 255 255 / 0.95)"
                            onColor="var(--primary-foreground)"
                            onBackground="var(--primary)"
                            className={bellFocus}
                        />
                        {product.launchesAt && (
                            <AddToCalendar event={{ id: product.id, name: product.name, launchesAt: product.launchesAt, href: product.href }} />
                        )}
                    </div>

                    {asking && (
                        <form onSubmit={signUp} className="mt-3 flex gap-2">
                            <label htmlFor={inputId} className="sr-only">
                                Email for {product.name}
                            </label>
                            <input
                                id={inputId}
                                type="email"
                                required
                                autoFocus
                                autoComplete="email"
                                placeholder="you@example.com"
                                value={data.email}
                                onChange={(event) => setData('email', event.target.value)}
                                className="rounded-pill h-9 min-w-0 flex-1 bg-white/95 px-3.5 text-sm text-neutral-900 placeholder:text-neutral-500 focus-visible:ring-[3px] focus-visible:ring-white/60 focus-visible:outline-none"
                            />
                            <button
                                type="submit"
                                disabled={processing}
                                className="bg-primary text-primary-foreground rounded-pill h-9 shrink-0 px-4 text-sm font-medium focus-visible:ring-[3px] focus-visible:ring-white/60 focus-visible:outline-none disabled:opacity-60"
                            >
                                Sign up
                            </button>
                        </form>
                    )}
                    {errors.email && (
                        <p className="mt-2 text-xs font-medium text-white" role="alert">
                            {errors.email}
                        </p>
                    )}
                </div>
            </CardArt>
        </article>
    );
}
