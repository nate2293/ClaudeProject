import BellToggle from '@/components/BellToggle';
import { FlipCalendar } from '@/components/ui/flip-calendar';
import { formatPrice } from '@/lib/format';
import { cn } from '@/lib/utils';
import { type SharedData } from '@/types';
import type { Product } from '@/types/shop';
import { router, useForm, usePage } from '@inertiajs/react';
import { type FormEvent, useEffect, useId, useState } from 'react';
import { AddToCalendar, LaunchCountdown } from '../launch-countdown';
import { CardArt, cardClass, ProductScrollSection, tint } from './new-in-gallery';

const dayKey = (date: Date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

/**
 * Brings a card into view. The row is pinned and slid sideways by the page's
 * scroll (see ScrollHorizontal), so this scrolls the page to the point where
 * the card sits at the row's start; an unpinned row just scrolls sideways.
 */
function revealCard(card: HTMLElement) {
    const section = card.closest('section');
    const row = card.parentElement;
    const frame = row?.parentElement;
    const smooth = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    if (!section || !row || !frame || !('pinned' in section.dataset)) {
        card.scrollIntoView({ behavior: smooth, inline: 'start', block: 'nearest' });
        return;
    }
    const distance = row.scrollWidth - frame.clientWidth;
    const travel = section.offsetHeight - frame.offsetHeight;
    const padding = parseFloat(getComputedStyle(row).paddingLeft) || 0;
    const progress = distance > 0 ? Math.min(1, Math.max(0, (card.offsetLeft - padding) / distance)) : 0;
    scrollTo({ top: section.getBoundingClientRect().top + scrollY + progress * travel + 1, behavior: smooth });
}

/**
 * Pieces with a launch date still to come, in the same sideways-scrolling row
 * as New in, with a flip calendar of launch days in the heading: pick a day
 * and the row slides to what lands then, outlined.
 */
export function ComingSoonSection({ products, alerted }: { products: Product[]; alerted: number[] }) {
    const launches = products.filter((p): p is Product & { launchesAt: string } => !!p.launchesAt);
    const launchDays = new Set(launches.map((p) => dayKey(new Date(p.launchesAt))));
    const [day, setDay] = useState(() => (launches[0] ? new Date(launches[0].launchesAt) : new Date()));
    const [picked, setPicked] = useState(false);
    const onDay = launches.filter((p) => dayKey(new Date(p.launchesAt)) === dayKey(day));

    const choose = (date: Date) => {
        setDay(date);
        setPicked(true);
        const first = launches.find((p) => dayKey(new Date(p.launchesAt)) === dayKey(date));
        const card = first && document.querySelector<HTMLElement>(`[data-launch-card="${first.id}"]`);
        if (card) revealCard(card);
    };

    return (
        <>
            <ProductScrollSection
                title="Coming soon"
                description="Pieces landing shortly. Ring the bell and we’ll email you the day they go on sale."
                products={products}
                minimum={1}
                aside={
                    launches.length > 0 && (
                        <FlipCalendar
                            value={day}
                            onChange={choose}
                            label="Launch days"
                            name="launch calendar"
                            describe={() => 'launch day'}
                            isSelectable={(date) => launchDays.has(dayKey(date))}
                            isMarked={(date) => launchDays.has(dayKey(date))}
                            className="shrink-0"
                        />
                    )
                }
                renderCard={(product) => (
                    <ComingSoonCard
                        product={product}
                        alerted={alerted.includes(product.id)}
                        highlighted={picked && onDay.some((p) => p.id === product.id)}
                    />
                )}
            />
            <p className="sr-only" role="status">
                {picked &&
                    `${onDay.map((p) => p.name).join(' and ')} ${onDay.length === 1 ? 'launches' : 'launch'} ${day.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}.`}
            </p>
        </>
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
function ComingSoonCard({ product, alerted, highlighted = false }: { product: Product; alerted: boolean; highlighted?: boolean }) {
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
        <article
            data-launch-card={product.id}
            className={cn(
                cardClass,
                'ring-primary ring-offset-background ring-offset-2 transition-shadow duration-500',
                highlighted ? 'ring-4' : 'ring-0',
            )}
            style={tint(product)}
            aria-label={product.name}
        >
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
