import PeekRating from '@/components/PeekRating';
import { router } from '@inertiajs/react';
import { Star } from 'lucide-react';
import { type FormEvent, useEffect, useId, useState } from 'react';

/** What each star means, shown above it while choosing. */
const LABELS = ['Not for me', 'Could be better', 'Good', 'Really good', 'Love it'];

/** Shop colours for React Bits' PeekRating. */
const colours = {
    activeColor: 'var(--primary)',
    idleColor: 'color-mix(in srgb, var(--muted-foreground) 35%, transparent)',
    tipColor: 'var(--foreground)',
    tipTextColor: 'var(--background)',
};

/** The average rating for a piece, read-only, with how many people gave it. */
export function RatingSummary({ rating }: { rating: { average: number; count: number } | null }) {
    if (!rating) {
        return (
            <p className="text-muted-foreground mt-2 flex items-center gap-2 text-sm">
                <PeekRating value={0} readOnly size={16} {...colours} />
                <span>No ratings yet</span>
            </p>
        );
    }

    return (
        <p className="text-muted-foreground mt-2 flex items-center gap-2 text-sm">
            <PeekRating value={Math.round(rating.average)} readOnly size={16} {...colours} />
            <span>
                <span className="text-foreground font-medium">{rating.average.toFixed(1)}</span> from {rating.count}{' '}
                {rating.count === 1 ? 'rating' : 'ratings'}
            </span>
        </p>
    );
}

/** Stars shown greyed out on an order that hasn't been sent yet, so customers know rating is coming. */
export function RateProductLater() {
    return (
        <div className="mt-2">
            <PeekRating value={0} disabled size={20} ariaLabel="Rating opens once this order has been sent" {...colours} />
            <p className="text-muted-foreground text-xs">You can rate this once it’s been sent.</p>
        </div>
    );
}

export interface Review {
    id: number;
    rating: number;
    review: string;
    author: string;
    /** ISO date (YYYY-MM-DD). */
    date: string;
}

/** Longest review, matching Ratings::REVIEW_MAX on the server. */
const REVIEW_MAX = 500;

/** A product card's rating: one star, the average and how many, e.g. ★ 4.5 (12). */
export function CardRating({ rating }: { rating: { average: number; count: number } }) {
    return (
        <span
            className="inline-flex items-center gap-1"
            aria-label={`Rated ${rating.average.toFixed(1)} out of 5 from ${rating.count} ${rating.count === 1 ? 'rating' : 'ratings'}`}
        >
            <Star aria-hidden className="fill-primary text-primary size-3.5" />
            <span className="text-foreground font-medium">{rating.average.toFixed(1)}</span>
            <span>({rating.count})</span>
        </span>
    );
}

/** Written reviews on a product page: stars, words, who (first name and initial) and when. */
export function ReviewList({ reviews }: { reviews: Review[] }) {
    if (reviews.length === 0) return null;

    return (
        <ul className="divide-border divide-y">
            {reviews.map((review) => (
                <li key={review.id} className="py-5 first:pt-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <PeekRating value={review.rating} readOnly size={14} ariaLabel={`${review.rating} out of 5`} {...colours} />
                        <span className="text-foreground text-sm font-medium">{LABELS[review.rating - 1]}</span>
                    </div>
                    <p className="mt-2 leading-relaxed whitespace-pre-line">{review.review}</p>
                    <p className="text-muted-foreground mt-2 text-xs">
                        {review.author} ·{' '}
                        <time dateTime={review.date}>
                            {new Date(review.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
                        </time>{' '}
                        · Bought this
                    </p>
                </li>
            ))}
        </ul>
    );
}

/**
 * Lets a customer rate a piece they've received (choosing the same star again
 * clears it) and, once rated, add or edit a short written review.
 */
export function RateProduct({
    productId,
    productName,
    value,
    review = '',
}: {
    productId: number;
    productName: string;
    value: number;
    review?: string | null;
}) {
    const [rating, setRating] = useState(value);
    const [writing, setWriting] = useState(false);
    const [text, setText] = useState(review ?? '');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string>();
    const fieldId = useId();

    useEffect(() => {
        setRating(value);
    }, [value]);

    useEffect(() => {
        setText(review ?? '');
    }, [review]);

    const send = (data: { rating: number; review?: string }, onError: () => void, onSuccess?: () => void) => {
        setError(undefined);
        router.post(
            route('account.ratings.store'),
            { product_id: productId, ...data },
            {
                preserveScroll: true,
                preserveState: true,
                onError: (errors) => {
                    onError();
                    setError(errors.review ?? errors.rating);
                },
                onSuccess,
                onFinish: () => setSaving(false),
            },
        );
    };

    const save = (next: number) => {
        const previous = rating;
        setRating(next);
        if (next === 0) setWriting(false);
        send({ rating: next }, () => setRating(previous));
    };

    const saveReview = (event: FormEvent) => {
        event.preventDefault();
        setSaving(true);
        send(
            { rating, review: text },
            () => undefined,
            () => setWriting(false),
        );
    };

    return (
        <div className="mt-2">
            <PeekRating value={rating} onChange={save} labels={LABELS} size={20} ariaLabel={`Rate ${productName}`} {...colours} />

            {rating > 0 && !writing && (
                <div className="mt-1 text-xs">
                    {review ? <p className="text-foreground/80 mb-1 line-clamp-2 italic">“{review}”</p> : null}
                    <button type="button" onClick={() => setWriting(true)} className="text-foreground font-medium underline underline-offset-4">
                        {review ? 'Edit your review' : 'Add a short review'}
                    </button>
                </div>
            )}

            {rating > 0 && writing && (
                <form onSubmit={saveReview} className="mt-2 max-w-md">
                    <label htmlFor={fieldId} className="text-xs font-medium">
                        Your review of {productName}
                    </label>
                    <textarea
                        id={fieldId}
                        value={text}
                        onChange={(event) => setText(event.target.value)}
                        maxLength={REVIEW_MAX}
                        rows={3}
                        autoFocus
                        placeholder="How’s the fit and the cloth? Would you buy it again?"
                        className="border-input bg-background focus-visible:ring-ring/50 mt-1 w-full rounded-md border px-3 py-2 text-sm outline-none focus-visible:ring-[3px]"
                    />
                    <div className="mt-1 flex items-center justify-between gap-3">
                        <span className="text-muted-foreground text-xs tabular-nums">
                            {text.length}/{REVIEW_MAX}
                        </span>
                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={() => (setWriting(false), setText(review ?? ''))}
                                className="text-muted-foreground text-xs font-medium"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={saving}
                                className="bg-primary text-primary-foreground rounded-pill px-3 py-1.5 text-xs font-medium disabled:opacity-60"
                            >
                                {saving ? 'Saving…' : 'Save review'}
                            </button>
                        </div>
                    </div>
                    <p className="text-muted-foreground mt-1 text-xs">Shown on the product page with your first name and initial.</p>
                </form>
            )}

            {error && (
                <p className="text-brand text-xs font-medium" role="alert">
                    {error}
                </p>
            )}
        </div>
    );
}
