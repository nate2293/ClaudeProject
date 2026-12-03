import PeekRating from '@/components/PeekRating';
import { router } from '@inertiajs/react';
import { useEffect, useState } from 'react';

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

/** Lets a customer rate a piece they've received; choosing the same star again clears it. */
export function RateProduct({ productId, productName, value }: { productId: number; productName: string; value: number }) {
    const [rating, setRating] = useState(value);
    const [error, setError] = useState<string>();

    useEffect(() => {
        setRating(value);
    }, [value]);

    const save = (next: number) => {
        const previous = rating;
        setRating(next);
        setError(undefined);
        router.post(
            route('account.ratings.store'),
            { product_id: productId, rating: next },
            {
                preserveScroll: true,
                preserveState: true,
                onError: (errors) => {
                    setRating(previous);
                    setError(errors.rating);
                },
            },
        );
    };

    return (
        <div className="mt-2">
            <PeekRating value={rating} onChange={save} labels={LABELS} size={20} ariaLabel={`Rate ${productName}`} {...colours} />
            {error && (
                <p className="text-brand text-xs font-medium" role="alert">
                    {error}
                </p>
            )}
        </div>
    );
}
