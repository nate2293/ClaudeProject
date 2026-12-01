import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { type SharedData } from '@/types';
import type { Product } from '@/types/shop';
import { useForm, usePage } from '@inertiajs/react';
import { BellRing } from 'lucide-react';
import { type FormEvent, useEffect, useId, useState } from 'react';

interface BackInStockFormProps {
    product: Product;
    colour: string;
    /** Sizes of this colour that are sold out. */
    soldOutSizes: string[];
}

/**
 * "Email me when it's back" for a sold-out size: one email when it returns,
 * nothing else. Collapsed to a link until the shopper asks for it.
 */
export function BackInStockForm({ product, colour, soldOutSizes }: BackInStockFormProps) {
    const { auth } = usePage<SharedData>().props;
    const [open, setOpen] = useState(false);
    const id = useId();
    const { data, setData, post, processing, errors, wasSuccessful, reset } = useForm({
        product_id: product.id,
        colour,
        size: soldOutSizes[0] ?? '',
        email: auth.user?.email ?? '',
    });

    // Follow the colour picker, and keep the size to one that's sold out in it.
    useEffect(() => {
        setData((current) => ({ ...current, colour, size: soldOutSizes.includes(current.size) ? current.size : (soldOutSizes[0] ?? '') }));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [colour, soldOutSizes.join('|')]);

    if (soldOutSizes.length === 0) return null;

    const submit = (event: FormEvent) => {
        event.preventDefault();
        post(route('stock-alerts.store'), { preserveScroll: true, onSuccess: () => reset('size') });
    };

    if (!open) {
        return (
            <button
                type="button"
                onClick={() => setOpen(true)}
                aria-expanded={false}
                className="text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex items-center gap-2 rounded-sm text-sm underline underline-offset-4 focus-visible:ring-2 focus-visible:outline-none"
            >
                <BellRing aria-hidden className="size-4" />
                {soldOutSizes.length === product.sizes.length ? 'Sold out in this colour?' : 'Your size sold out?'} Email me when it’s back
            </button>
        );
    }

    return (
        <form onSubmit={submit} className="bg-muted/60 rounded-tile space-y-3 p-4" aria-labelledby={`${id}-title`}>
            <p id={`${id}-title`} className="flex items-center gap-2 text-sm font-medium">
                <BellRing aria-hidden className="size-4" />
                Email me when it’s back in {colour}
            </p>
            {wasSuccessful ? (
                <p role="status" className="text-sm">
                    Done. We’ll send you one email when it’s back.
                </p>
            ) : (
                <>
                    <div className="flex flex-wrap gap-2">
                        <label htmlFor={`${id}-size`} className="sr-only">
                            Size
                        </label>
                        <select
                            id={`${id}-size`}
                            value={data.size}
                            onChange={(event) => setData('size', event.target.value)}
                            className="border-input bg-background focus-visible:ring-ring h-10 rounded-md border px-3 text-sm focus-visible:ring-2 focus-visible:outline-none"
                        >
                            {soldOutSizes.map((size) => (
                                <option key={size} value={size}>
                                    {/^one size$/i.test(size) ? size : `Size ${size}`}
                                </option>
                            ))}
                        </select>
                        <label htmlFor={`${id}-email`} className="sr-only">
                            Email address
                        </label>
                        <Input
                            id={`${id}-email`}
                            type="email"
                            required
                            autoComplete="email"
                            placeholder="you@example.com"
                            value={data.email}
                            onChange={(event) => setData('email', event.target.value)}
                            className="h-10 min-w-0 flex-1 basis-48"
                        />
                        <Button type="submit" loading={processing}>
                            Notify me
                        </Button>
                    </div>
                    <InputError message={errors.email ?? errors.size ?? errors.colour} />
                    <p className="text-muted-foreground text-xs">We’ll only use your email for this one message.</p>
                </>
            )}
        </form>
    );
}
