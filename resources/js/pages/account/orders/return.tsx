import InputError from '@/components/input-error';
import { ProductImage } from '@/components/shop/product-image';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import AccountLayout, { AccountPanel } from '@/layouts/account-layout';
import { formatDate } from '@/lib/format';
import { Link, useForm } from '@inertiajs/react';
import { ChevronLeft, RotateCcw } from 'lucide-react';
import { type FormEvent, useState } from 'react';

interface ReturnableItem {
    id: number;
    name: string;
    colour: string;
    size: string;
    returnable: number;
    image: string | null;
    swatch: string;
}

interface ReturnPageProps {
    order: { reference: string; returnBy: string | null };
    items: ReturnableItem[];
    reasons: { value: string; label: string }[];
}

interface Choice {
    selected: boolean;
    quantity: number;
    reason: string;
}

/** Choose what to send back from an order, how many, and why. */
export default function StartReturn({ order, items, reasons }: ReturnPageProps) {
    const [choices, setChoices] = useState<Record<number, Choice>>(() =>
        Object.fromEntries(items.map((item) => [item.id, { selected: items.length === 1, quantity: item.returnable, reason: '' }])),
    );
    const { data, setData, post, processing, errors, transform } = useForm({ note: '' });

    const update = (id: number, change: Partial<Choice>) => setChoices((current) => ({ ...current, [id]: { ...current[id], ...change } }));
    const chosen = items.filter((item) => choices[item.id].selected);
    const missingReason = chosen.some((item) => !choices[item.id].reason);

    const submit = (event: FormEvent) => {
        event.preventDefault();
        transform((form) => ({
            ...form,
            items: chosen.map((item) => ({ id: item.id, quantity: choices[item.id].quantity, reason: choices[item.id].reason })),
        }));
        post(route('account.returns.store', order.reference));
    };

    const selectClass =
        'border-input bg-background focus-visible:ring-ring h-10 rounded-md border px-3 text-sm focus-visible:ring-2 focus-visible:outline-none';

    return (
        <AccountLayout
            title={`Return items from ${order.reference}`}
            crumbs={[{ label: order.reference, href: route('account.orders.show', order.reference) }, { label: 'Return items' }]}
        >
            <Link
                href={route('account.orders.show', order.reference)}
                className="text-muted-foreground hover:text-foreground mb-3 inline-flex items-center gap-1 text-sm"
            >
                <ChevronLeft className="size-4" aria-hidden />
                Order {order.reference}
            </Link>

            <form onSubmit={submit}>
                <AccountPanel>
                    <div className="flex items-center gap-3 border-b p-5 sm:p-6">
                        <RotateCcw className="size-6" strokeWidth={1.5} aria-hidden />
                        <div>
                            <h2 className="font-display text-xl sm:text-2xl">Return items</h2>
                            <p className="text-muted-foreground text-sm">
                                Choose what you’re sending back{order.returnBy && <> by {formatDate(order.returnBy)}</>}. Items should be unworn, with
                                their tags.
                            </p>
                        </div>
                    </div>

                    <fieldset>
                        <legend className="sr-only">Items to return</legend>
                        <ul className="divide-y">
                            {items.map((item) => {
                                const choice = choices[item.id];
                                return (
                                    <li key={item.id} className="flex flex-wrap items-start gap-4 p-5 sm:px-6">
                                        {/* The checkbox is a button: the label points at it rather than wrapping it, or a click would toggle it twice. */}
                                        <div className="flex flex-1 basis-64 items-start gap-4">
                                            <Checkbox
                                                id={`return-item-${item.id}`}
                                                checked={choice.selected}
                                                onCheckedChange={(checked) => update(item.id, { selected: checked === true })}
                                                className="mt-1"
                                            />
                                            <label htmlFor={`return-item-${item.id}`} className="flex cursor-pointer items-start gap-4">
                                                <span className="rounded-tile block aspect-[3/4] w-16 shrink-0 overflow-hidden">
                                                    <ProductImage src={item.image} swatch={item.swatch} alt="" />
                                                </span>
                                                <span className="text-sm">
                                                    <span className="block font-medium">{item.name}</span>
                                                    <span className="text-muted-foreground block">
                                                        {item.colour}, size {item.size}
                                                    </span>
                                                </span>
                                            </label>
                                        </div>
                                        {choice.selected && (
                                            <div className="flex flex-wrap gap-2">
                                                {item.returnable > 1 && (
                                                    <label className="text-sm">
                                                        <span className="sr-only">How many of {item.name}</span>
                                                        <select
                                                            value={choice.quantity}
                                                            onChange={(event) => update(item.id, { quantity: Number(event.target.value) })}
                                                            className={selectClass}
                                                        >
                                                            {Array.from({ length: item.returnable }, (_, i) => i + 1).map((n) => (
                                                                <option key={n} value={n}>
                                                                    {n} of {item.returnable}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </label>
                                                )}
                                                <label className="text-sm">
                                                    <span className="sr-only">Why are you returning {item.name}?</span>
                                                    <select
                                                        value={choice.reason}
                                                        onChange={(event) => update(item.id, { reason: event.target.value })}
                                                        required
                                                        aria-invalid={!choice.reason}
                                                        className={selectClass}
                                                    >
                                                        <option value="" disabled>
                                                            Reason for returning
                                                        </option>
                                                        {reasons.map((reason) => (
                                                            <option key={reason.value} value={reason.value}>
                                                                {reason.label}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </label>
                                            </div>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    </fieldset>

                    <div className="space-y-3 border-t p-5 sm:p-6">
                        <label htmlFor="return-note" className="text-sm font-medium">
                            Anything we should know? (optional)
                        </label>
                        <textarea
                            id="return-note"
                            value={data.note}
                            onChange={(event) => setData('note', event.target.value)}
                            maxLength={1000}
                            rows={3}
                            className="border-input bg-background focus-visible:ring-ring w-full rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:outline-none"
                        />
                        <InputError message={(errors as Record<string, string>).items ?? errors.note} />
                        <div className="flex flex-wrap items-center gap-3">
                            <Button type="submit" loading={processing} disabled={chosen.length === 0 || missingReason}>
                                Start return
                            </Button>
                            <p className="text-muted-foreground text-sm">
                                {chosen.length === 0
                                    ? 'Choose at least one item.'
                                    : missingReason
                                      ? 'Choose a reason for each item.'
                                      : 'We’ll email you how to send it back.'}
                            </p>
                        </div>
                    </div>
                </AccountPanel>
            </form>
        </AccountLayout>
    );
}
