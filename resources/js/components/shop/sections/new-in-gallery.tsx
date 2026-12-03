import DecryptedText from '@/components/ui/decrypted-text';
import { ScrollHorizontal } from '@/components/ui/scroll-horizontal';
import { formatPrice } from '@/lib/format';
import { cn } from '@/lib/utils';
import { type SharedData } from '@/types';
import type { Product } from '@/types/shop';
import { Link, useForm, usePage } from '@inertiajs/react';
import { ArrowRight, BellRing, Check } from 'lucide-react';
import { type CSSProperties, type FormEvent, type ReactNode, useId, useState } from 'react';
import { Container } from '../container';
import { ProductImage } from '../product-image';

type Tab = 'new' | 'soon';

const TABS: Record<Tab, { title: string; description: string }> = {
    new: { title: 'New in', description: 'The latest pieces in the collection.' },
    soon: { title: 'Coming soon', description: 'Pieces landing shortly. Ask us to email you the day they go on sale.' },
};

const cardClass =
    'group rounded-tile bg-secondary relative block aspect-[4/5] w-[min(72vw,22rem,calc((100svh-17rem)*0.8))] shrink-0 overflow-hidden lg:w-[min(25rem,calc((100svh-17rem)*0.8))]';

/**
 * The newest pieces and, in a second tab, the ones coming soon: pinned to the
 * screen and slid sideways as the shopper scrolls.
 */
export function NewInGallery({ products, comingSoon = [] }: { products: Product[]; comingSoon?: Product[] }) {
    const hasNew = products.length >= 3;
    const hasSoon = comingSoon.length > 0;
    const [tab, setTab] = useState<Tab>(hasNew ? 'new' : 'soon');
    const ids = useId();

    if (!hasNew && !hasSoon) return null;

    const tabs = (['new', 'soon'] as const).filter((key) => (key === 'new' ? hasNew : hasSoon));
    const shown = tab === 'new' ? products : comingSoon;

    return (
        <ScrollHorizontal
            label="New in and coming soon"
            trackClassName="gap-4 px-4 sm:gap-6 sm:px-6 lg:px-[max(2rem,calc((100%-80rem)/2+2rem))]"
            header={
                <Container className="mb-8 flex flex-wrap items-end justify-between gap-6">
                    <div>
                        <h2 className="font-display text-3xl leading-tight sm:text-4xl">
                            {/* Decodes as it scrolls into view and again on each tab, and scrambles near the cursor. */}
                            <DecryptedText
                                text={TABS[tab].title}
                                animateOn="inViewHover"
                                sequential
                                revealDirection="start"
                                speed={60}
                                maxIterations={10}
                                hoverRadius={100}
                                scrambleColor="var(--brand)"
                                characters="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"
                            />
                        </h2>
                        <p className="text-muted-foreground mt-2">{TABS[tab].description}</p>
                    </div>

                    <div className="flex items-center gap-5">
                        {tabs.length > 1 && (
                            <div role="tablist" aria-label="Show" className="bg-secondary rounded-pill flex p-1">
                                {tabs.map((key) => (
                                    <button
                                        key={key}
                                        type="button"
                                        role="tab"
                                        id={`${ids}-${key}`}
                                        aria-selected={tab === key}
                                        aria-controls={`${ids}-panel`}
                                        onClick={() => setTab(key)}
                                        className={cn(
                                            'rounded-pill focus-visible:ring-ring px-4 py-1.5 text-sm font-medium transition-colors focus-visible:ring-[3px] focus-visible:outline-none',
                                            tab === key ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
                                        )}
                                    >
                                        {TABS[key].title}
                                        {key === 'soon' && <span className="text-muted-foreground ml-1.5 tabular-nums">{comingSoon.length}</span>}
                                    </button>
                                ))}
                            </div>
                        )}
                        {tab === 'new' && (
                            <Link
                                href={route('shop.index', { sort: 'newest' })}
                                className="shrink-0 text-sm font-medium underline decoration-1 underline-offset-4 hover:decoration-2"
                            >
                                Shop all new
                            </Link>
                        )}
                    </div>
                </Container>
            }
        >
            <div role="tabpanel" id={`${ids}-panel`} aria-labelledby={`${ids}-${tab}`} className="contents">
                {shown.map((product, index) =>
                    tab === 'new' ? (
                        <NewInCard key={product.id} product={product} number={index + 1} />
                    ) : (
                        <ComingSoonCard key={product.id} product={product} />
                    ),
                )}
            </div>
        </ScrollHorizontal>
    );
}

/** The photo with the piece's colour pooling at the bottom and a shade so the words always read. */
function CardArt({ product, children }: { product: Product; children: ReactNode }) {
    return (
        <>
            <ProductImage
                src={product.image}
                alt=""
                swatch={product.swatch}
                className="transition-[scale] duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none"
            />
            <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_55%,var(--tint))] mix-blend-multiply" />
            <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_45%,rgb(0_0_0/0.6))]" />
            <div className="absolute inset-x-6 bottom-6 text-white">{children}</div>
        </>
    );
}

const tint = (product: Product) => ({ '--tint': product.colours[0]?.hex ?? product.swatch }) as CSSProperties;

function NewInCard({ product, number }: { product: Product; number: number }) {
    return (
        <Link
            href={product.href}
            className={cn(cardClass, 'focus-visible:ring-ring focus-visible:ring-[3px] focus-visible:outline-none')}
            style={tint(product)}
        >
            <CardArt product={product}>
                <span className="mb-2 block font-mono text-xs tracking-widest text-white/75">{String(number).padStart(2, '0')}</span>
                <h3 className="font-display text-2xl leading-tight font-semibold">{product.name}</h3>
                <p className="mt-2 flex items-center gap-2 text-sm text-white/85">
                    {formatPrice(product.price)}
                    <ArrowRight
                        aria-hidden
                        className="size-4 -translate-x-1 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100"
                    />
                </p>
            </CardArt>
        </Link>
    );
}

const launchDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });

/** A piece that isn't on sale yet: when it lands, and "Notify me" for an email on the day. */
function ComingSoonCard({ product }: { product: Product }) {
    const { auth } = usePage<SharedData>().props;
    const [asking, setAsking] = useState(false);
    const inputId = useId();
    const { data, setData, post, processing, errors, wasSuccessful } = useForm({ product_id: product.id, email: auth.user?.email ?? '' });

    const submit = (event?: FormEvent) => {
        event?.preventDefault();
        post(route('launch-alerts.store'), { preserveScroll: true, preserveState: true });
    };

    // Signed-in shoppers are signed up in one click with their account email; guests type theirs.
    const notify = () => (auth.user ? submit() : setAsking(true));

    return (
        <article className={cardClass} style={tint(product)} aria-label={product.name}>
            <CardArt product={product}>
                {product.launchesAt && (
                    <span className="rounded-pill mb-3 inline-block bg-white/90 px-2.5 py-1 text-xs font-medium text-neutral-900">
                        Coming {launchDate(product.launchesAt)}
                    </span>
                )}
                <h3 className="font-display text-2xl leading-tight font-semibold">{product.name}</h3>
                <p className="mt-1 text-sm text-white/85">{formatPrice(product.price)}</p>

                <div className="mt-4">
                    {wasSuccessful ? (
                        <p className="flex items-center gap-2 text-sm font-medium" role="status">
                            <Check aria-hidden className="size-4" /> We’ll email you when it’s here
                        </p>
                    ) : asking ? (
                        <form onSubmit={submit} className="flex gap-2">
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
                                className="bg-primary text-primary-foreground rounded-pill h-9 shrink-0 px-4 text-sm font-medium disabled:opacity-60"
                            >
                                Notify me
                            </button>
                        </form>
                    ) : (
                        <button
                            type="button"
                            onClick={notify}
                            disabled={processing}
                            className="rounded-pill inline-flex h-9 items-center gap-2 bg-white/95 px-4 text-sm font-medium text-neutral-900 transition hover:bg-white focus-visible:ring-[3px] focus-visible:ring-white/60 focus-visible:outline-none disabled:opacity-60"
                        >
                            <BellRing aria-hidden className="size-4" /> Notify me
                        </button>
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
