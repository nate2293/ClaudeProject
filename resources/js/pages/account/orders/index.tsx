import { OrderProgress } from '@/components/account/order-progress';
import { Pagination } from '@/components/shop/catalogue/pagination';
import { EmptyState } from '@/components/shop/empty-state';
import { ProductImage } from '@/components/shop/product-image';
import { Button } from '@/components/ui/button';
import { FlipCalendar } from '@/components/ui/flip-calendar';
import AccountLayout, { AccountPanel } from '@/layouts/account-layout';
import { cn } from '@/lib/utils';
import type { AccountOrder, Paginated } from '@/types/shop';
import { Link } from '@inertiajs/react';
import { CalendarDays, Package, Truck } from 'lucide-react';
import { useState } from 'react';

export const formatDate = (iso: string, withWeekday = false) =>
    new Date(iso).toLocaleDateString('en-GB', { ...(withWeekday && { weekday: 'long' }), day: 'numeric', month: 'long', year: 'numeric' });

const MAX_THUMBNAILS = 4;

interface CalendarEvent {
    /** YYYY-MM-DD */
    date: string;
    kind: 'placed' | 'sent' | 'delivered';
    reference: string;
    href: string;
}

const fromDay = (day: string) => {
    const [y, m, d] = day.split('-').map(Number);
    return new Date(y, m - 1, d);
};
const toDay = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/**
 * The order calendar: days something happened to an order (placed, sent,
 * delivered) are marked; picking one flips the date over, lists what
 * happened, and outlines those orders when they're on this page.
 */
function OrderCalendar({ events, onPick }: { events: CalendarEvent[]; onPick: (references: string[]) => void }) {
    const days = new Set(events.map((event) => event.date));
    const [day, setDay] = useState(() => fromDay(events[events.length - 1].date));
    const [picked, setPicked] = useState(false);
    const onDay = events.filter((event) => event.date === toDay(day));

    const choose = (date: Date) => {
        setDay(date);
        setPicked(true);
        const references = [...new Set(events.filter((event) => event.date === toDay(date)).map((event) => event.reference))];
        onPick(references);
        const card = document.querySelector<HTMLElement>(`[data-order="${references[0]}"]`);
        card?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
    };

    return (
        <AccountPanel className="mb-2 p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
                <div className="max-w-xs">
                    <h2 className="flex items-center gap-2 font-semibold">
                        <CalendarDays aria-hidden className="size-5" strokeWidth={1.5} />
                        Order calendar
                    </h2>
                    <p className="text-muted-foreground mt-1 text-sm">
                        Days you ordered, and when parcels were sent and delivered, are marked. Pick one to see what happened.
                    </p>
                    <div className="mt-4 min-h-12 text-sm" role="status">
                        {picked && (
                            <>
                                <p className="font-medium">
                                    {day.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                                </p>
                                <ul className="mt-1 space-y-0.5">
                                    {onDay.map((event) => (
                                        <li key={`${event.reference}-${event.kind}`}>
                                            <Link href={event.href} className="underline underline-offset-4">
                                                {event.reference}
                                            </Link>{' '}
                                            {event.kind}
                                        </li>
                                    ))}
                                </ul>
                            </>
                        )}
                    </div>
                </div>
                <FlipCalendar
                    value={day}
                    onChange={choose}
                    label="Order days"
                    name="order calendar"
                    describe={(date) =>
                        events
                            .filter((event) => event.date === toDay(date))
                            .map((event) => `${event.reference} ${event.kind}`)
                            .join(', ')
                    }
                    placement="beside"
                    defaultOpen
                    earliest={fromDay(events[0].date)}
                    latest={new Date()}
                    isSelectable={(date) => days.has(toDay(date))}
                    isMarked={(date) => days.has(toDay(date))}
                />
            </div>
        </AccountPanel>
    );
}

export default function Orders({ orders, calendar }: { orders: Paginated<AccountOrder>; calendar: CalendarEvent[] }) {
    const [highlighted, setHighlighted] = useState<string[]>([]);

    return (
        <AccountLayout title="My orders">
            <AccountPanel className="mb-2 flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
                <div className="flex items-center gap-3">
                    <Package className="size-6" strokeWidth={1.5} aria-hidden />
                    <h2 className="font-display text-xl sm:text-2xl">My orders</h2>
                </div>
                <Button variant="outline" asChild>
                    <Link href={route('pages.contact')}>Need help?</Link>
                </Button>
                <p className="text-muted-foreground w-full text-sm">
                    Free returns within 30 days.{' '}
                    <Link href={route('pages.returns')} className="text-foreground underline underline-offset-4">
                        How returns work
                    </Link>
                </p>
            </AccountPanel>

            {calendar.length > 0 && <OrderCalendar events={calendar} onPick={setHighlighted} />}

            {orders.data.length === 0 ? (
                <AccountPanel>
                    <EmptyState
                        icon={Package}
                        title="No orders yet"
                        description="When you place an order, you'll be able to follow it here."
                        action={
                            <Button asChild>
                                <Link href={route('shop.index')}>Start shopping</Link>
                            </Button>
                        }
                    />
                </AccountPanel>
            ) : (
                <>
                    <p className="text-muted-foreground px-1 py-3 text-sm">
                        Showing {orders.meta.total} {orders.meta.total === 1 ? 'order' : 'orders'}
                    </p>
                    <div className="space-y-3">
                        {orders.data.map((order) => (
                            <OrderCard key={order.reference} order={order} highlighted={highlighted.includes(order.reference)} />
                        ))}
                    </div>
                    <div className="mt-6">
                        <Pagination meta={orders.meta} links={orders.links} />
                    </div>
                </>
            )}
        </AccountLayout>
    );
}

function OrderCard({ order, highlighted }: { order: AccountOrder; highlighted: boolean }) {
    const shown = order.items.slice(0, MAX_THUMBNAILS);
    const more = order.items.length - shown.length;

    return (
        <AccountPanel
            data-order={order.reference}
            className={cn('ring-primary ring-offset-background ring-offset-2 transition-shadow duration-500', highlighted ? 'ring-4' : 'ring-0')}
        >
            <div className="p-5 sm:p-6">
                <p className="text-muted-foreground text-xs">Order status</p>
                <h3 className="font-display mt-1 text-lg">{order.progress.title}</h3>
                <p className="text-muted-foreground mt-1 text-sm">{order.progress.detail}</p>
                <OrderProgress progress={order.progress} />
            </div>

            <div className="flex flex-col gap-5 border-t p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <ul className="flex gap-2" aria-label="Items in this order">
                    {shown.map((item) => (
                        <li key={item.id} className="w-16 sm:w-20">
                            <div className="rounded-tile aspect-[3/4] overflow-hidden">
                                <ProductImage src={item.image} swatch={item.swatch} alt={`${item.name}, ${item.colour}, size ${item.size}`} />
                            </div>
                        </li>
                    ))}
                    {more > 0 && (
                        <li className="bg-secondary text-muted-foreground rounded-tile flex aspect-[3/4] w-16 items-center justify-center text-sm sm:w-20">
                            +{more}
                        </li>
                    )}
                </ul>

                <div className="flex flex-col gap-2 sm:w-52">
                    {order.tracking?.url && (
                        <Button variant="outline" asChild>
                            <a href={order.tracking.url} target="_blank" rel="noopener noreferrer">
                                <Truck />
                                Track parcel
                            </a>
                        </Button>
                    )}
                    <Button variant={order.tracking?.url ? 'ghost' : 'outline'} asChild>
                        <Link href={order.href}>View order</Link>
                    </Button>
                </div>
            </div>

            <dl className="grid grid-cols-2 gap-x-6 gap-y-1 border-t px-5 py-4 text-xs sm:grid-cols-3 sm:px-6">
                <div>
                    <dt className="text-muted-foreground">Order no.</dt>
                    <dd className="font-medium">{order.reference}</dd>
                </div>
                <div>
                    <dt className="text-muted-foreground">Placed</dt>
                    <dd className="font-medium">{formatDate(order.placedAt)}</dd>
                </div>
                {order.returnBy && (
                    <div>
                        <dt className="text-muted-foreground">Return by</dt>
                        <dd className="font-medium">{formatDate(order.returnBy)}</dd>
                    </div>
                )}
            </dl>
        </AccountPanel>
    );
}
