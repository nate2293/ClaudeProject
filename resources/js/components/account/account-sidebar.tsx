import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useInitials } from '@/hooks/use-initials';
import { cn } from '@/lib/utils';
import { type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { Heart, KeyRound, LifeBuoy, Link2, LogOut, Mail, MapPin, Package, Palette, RotateCcw, UserRound, type LucideIcon } from 'lucide-react';

interface Item {
    label: string;
    /** A few words under the label on the sidebar cards. */
    hint: string;
    href: string;
    icon: LucideIcon;
    /** Paths that count as this item being open (defaults to href). */
    match?: string;
}

const GROUP_TITLES = ['Shopping', 'Settings'];

const groups = (): Item[][] => [
    [
        { label: 'My orders', hint: 'Track and return', href: route('account.orders'), icon: Package, match: '/account/orders' },
        { label: 'Saved items', hint: 'Pieces you like', href: route('saved.index'), icon: Heart },
        { label: 'Returns policy', hint: 'How returns work', href: route('pages.returns'), icon: RotateCcw },
        { label: 'Need help?', hint: 'FAQs and contact', href: route('pages.faq'), icon: LifeBuoy },
    ],
    [
        { label: 'My details', hint: 'Name and email', href: route('profile.edit'), icon: UserRound },
        { label: 'Addresses', hint: 'Where we deliver', href: route('account.addresses'), icon: MapPin },
        { label: 'Password', hint: 'Keep it secure', href: route('password.edit'), icon: KeyRound },
        { label: 'Contact preferences', hint: 'Emails we send', href: route('account.contact'), icon: Mail },
        { label: 'Social accounts', hint: 'Google sign-in', href: route('account.social'), icon: Link2 },
        { label: 'Appearance', hint: 'Light or dark', href: route('appearance'), icon: Palette },
    ],
];

const cardClass =
    'group/card bg-background rounded-tile relative block h-full overflow-hidden border p-3.5 text-left outline-none focus-visible:ring-ring focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-background';

/**
 * The inside of a sidebar card: the colour rises from the bottom on hover or
 * keyboard focus (and stays up on the page you're on), the label turns light,
 * and a big faint copy of the icon tips over in the corner.
 */
function CardContent({ item, active }: { item: Pick<Item, 'label' | 'hint' | 'icon'>; active: boolean }) {
    const Icon = item.icon;

    return (
        <>
            <span
                aria-hidden
                className={cn(
                    'from-primary absolute inset-0 bg-gradient-to-r to-[color-mix(in_srgb,var(--primary)_70%,black)] transition-transform duration-300 motion-reduce:transition-none',
                    active ? 'translate-y-0' : 'translate-y-full group-hover/card:translate-y-0 group-focus-visible/card:translate-y-0',
                )}
            />
            <Icon
                aria-hidden
                strokeWidth={1.25}
                className={cn(
                    'absolute -top-7 -right-7 z-10 size-24 transition-[rotate,color] duration-300 motion-reduce:transition-none',
                    active
                        ? 'text-primary-foreground/15 rotate-12'
                        : 'text-secondary group-hover/card:text-primary-foreground/15 group-focus-visible/card:text-primary-foreground/15 group-hover/card:rotate-12 group-focus-visible/card:rotate-12',
                )}
            />
            <Icon
                aria-hidden
                strokeWidth={1.5}
                className={cn(
                    'relative z-10 mb-2 size-5 transition-colors duration-300',
                    active
                        ? 'text-primary-foreground'
                        : 'text-primary group-hover/card:text-primary-foreground group-focus-visible/card:text-primary-foreground',
                )}
            />
            <span
                className={cn(
                    'relative z-10 block text-sm leading-snug font-medium transition-colors duration-300',
                    active ? 'text-primary-foreground' : 'group-hover/card:text-primary-foreground group-focus-visible/card:text-primary-foreground',
                )}
            >
                {item.label}
            </span>
            <span
                className={cn(
                    'relative z-10 mt-0.5 block text-xs transition-colors duration-300',
                    active
                        ? 'text-primary-foreground/75'
                        : 'text-muted-foreground group-hover/card:text-primary-foreground/75 group-focus-visible/card:text-primary-foreground/75',
                )}
            >
                {item.hint}
            </span>
        </>
    );
}

/** The account section the current page belongs to, e.g. My orders for an order's page. */
export function useAccountSection(): { label: string; href: string } | undefined {
    const isActive = useActive();
    const item = groups().flat().find(isActive);
    return item && { label: item.label, href: item.href };
}

function useActive() {
    const path = usePage().url.split('?')[0];

    return (item: Item) => (item.match ? path.startsWith(item.match) : path === new URL(item.href).pathname);
}

/**
 * Smaller screens: every account section as a grid of tabs above the content.
 * The open section's tab sits lifted on a green base; the others tip on hover
 * to show a dark one underneath (adapted from a "shift highlight" tabs design,
 * in the shop's colours).
 */
export function AccountSectionsBar() {
    const isActive = useActive();

    return (
        <nav aria-label="Account sections" className="mb-5 lg:hidden">
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {groups()
                    .flat()
                    .map((item) => {
                        const active = isActive(item);
                        return (
                            <li key={item.label} className={cn('rounded-lg transition-colors', active ? 'bg-primary' : 'bg-foreground')}>
                                <Link
                                    href={item.href}
                                    aria-current={active ? 'page' : undefined}
                                    className={cn(
                                        'bg-background focus-visible:ring-ring flex w-full origin-top-left items-center justify-center gap-2 rounded-lg border px-2 py-2.5 text-xs font-medium transition-all outline-none focus-visible:ring-2 focus-visible:ring-offset-2 motion-reduce:transition-none sm:text-sm',
                                        active
                                            ? 'border-primary text-primary -translate-y-1'
                                            : 'border-foreground text-foreground hover:-rotate-2 focus-visible:-rotate-2 motion-reduce:hover:rotate-0',
                                    )}
                                >
                                    <item.icon className="size-4 shrink-0" strokeWidth={1.5} aria-hidden />
                                    <span className="truncate">{item.label}</span>
                                </Link>
                            </li>
                        );
                    })}
            </ul>
        </nav>
    );
}

/** The account area's left-hand column: who's signed in, and every account section. */
export function AccountSidebar() {
    const { auth } = usePage<SharedData>().props;
    const getInitials = useInitials();
    const isActive = useActive();

    return (
        <aside className="space-y-2">
            <div className="bg-background rounded-card flex items-center gap-4 border p-5">
                <Avatar className="size-14">
                    {auth.user.avatar_url && <AvatarImage src={auth.user.avatar_url} alt="" referrerPolicy="no-referrer" />}
                    <AvatarFallback className="bg-primary text-primary-foreground font-display text-lg">{getInitials(auth.user.name)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                    <p className="text-muted-foreground text-sm">Hi,</p>
                    <p className="font-display text-lg leading-tight break-words">{auth.user.name}</p>
                </div>
            </div>

            <nav aria-label="Account" className="space-y-5 pt-3">
                {groups().map((items, i) => (
                    <section key={GROUP_TITLES[i]} aria-labelledby={`account-group-${i}`}>
                        <h2 id={`account-group-${i}`} className="text-muted-foreground mb-2 px-1 text-xs font-semibold tracking-wide uppercase">
                            {GROUP_TITLES[i]}
                        </h2>
                        <ul className="grid grid-cols-2 gap-2">
                            {items.map((item) => {
                                const active = isActive(item);
                                return (
                                    <li key={item.label}>
                                        <Link href={item.href} aria-current={active ? 'page' : undefined} className={cardClass}>
                                            <CardContent item={item} active={active} />
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                ))}

                <Link href={route('logout')} method="post" as="button" className={cn(cardClass, 'w-full')}>
                    <CardContent item={{ label: 'Sign out', hint: 'See you soon', icon: LogOut }} active={false} />
                </Link>
            </nav>
        </aside>
    );
}
