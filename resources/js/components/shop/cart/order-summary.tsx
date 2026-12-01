import { Separator } from '@/components/ui/separator';
import { formatPrice } from '@/lib/format';
import { type ReactNode } from 'react';
import { FreeDeliveryProgress } from './free-delivery-progress';

interface OrderSummaryProps {
    subtotal: number;
    shipping: number;
    total: number;
    /** When provided, shows progress towards free delivery. */
    freeShippingThreshold?: number;
    /** ISO currency code; defaults to the shop currency. */
    currency?: string;
    /** VAT included in the total, shown beneath it. */
    vat?: { rate: string; amount: number } | null;
    children?: ReactNode;
}

export function OrderSummary({ subtotal, shipping, total, freeShippingThreshold, currency, vat, children }: OrderSummaryProps) {
    return (
        <section aria-labelledby="summary-heading" className="bg-muted rounded-card p-6 sm:p-8">
            <h2 id="summary-heading" className="font-display text-2xl">
                Order summary
            </h2>

            {freeShippingThreshold !== undefined && (
                <FreeDeliveryProgress subtotal={subtotal} threshold={freeShippingThreshold} currency={currency} className="mt-5" />
            )}

            <dl className="mt-6 space-y-3 text-sm">
                <div className="flex justify-between">
                    <dt className="text-muted-foreground">Subtotal</dt>
                    <dd>{formatPrice(subtotal, currency)}</dd>
                </div>
                <div className="flex justify-between">
                    <dt className="text-muted-foreground">Delivery</dt>
                    <dd>{shipping === 0 ? 'Free' : formatPrice(shipping, currency)}</dd>
                </div>
                <Separator />
                <div className="flex justify-between text-base font-semibold">
                    <dt>Total</dt>
                    <dd>{formatPrice(total, currency)}</dd>
                </div>
                {vat && (
                    <div className="text-muted-foreground flex justify-between">
                        <dt>Includes VAT at {vat.rate}</dt>
                        <dd>{formatPrice(vat.amount, currency)}</dd>
                    </div>
                )}
            </dl>

            {children && <div className="mt-6">{children}</div>}
        </section>
    );
}
