import DecryptedText from '@/components/ui/decrypted-text';
import { formatPrice } from '@/lib/format';
import { type SharedData } from '@/types';
import type { Product } from '@/types/shop';
import { useForm, usePage } from '@inertiajs/react';
import { BellRing, Check } from 'lucide-react';
import { type FormEvent, useId, useState } from 'react';
import { Container } from '../container';
import { CardArt, tint } from './new-in-gallery';

/** Pieces with a launch date still to come, each with "Notify me" for an email on the day. */
export function ComingSoonSection({ products }: { products: Product[] }) {
    if (products.length === 0) return null;

    return (
        <Container>
            <section aria-labelledby="coming-soon-heading" className="border-border border-t py-16 sm:py-20">
                <div className="mb-10">
                    <h2 id="coming-soon-heading" className="font-display text-3xl leading-tight sm:text-4xl">
                        <DecryptedText
                            text="Coming soon"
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
                    <p className="text-muted-foreground mt-2">Pieces landing shortly. Ask us to email you the day they go on sale.</p>
                </div>
                <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
                    {products.map((product) => (
                        <li key={product.id}>
                            <ComingSoonCard product={product} />
                        </li>
                    ))}
                </ul>
            </section>
        </Container>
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
        <article
            className="group rounded-tile bg-secondary relative block aspect-[4/5] overflow-hidden"
            style={tint(product)}
            aria-label={product.name}
        >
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
