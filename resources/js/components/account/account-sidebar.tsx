import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useInitials } from '@/hooks/use-initials';
import { cn } from '@/lib/utils';
import { type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import {
    ChevronLeft,
    ChevronRight,
    Heart,
    KeyRound,
    LifeBuoy,
    Link2,
    LogOut,
    Mail,
    MapPin,
    Package,
    Palette,
    RotateCcw,
    UserRound,
    type LucideIcon,
} from 'lucide-react';

interface Item {
    label: string;
    /** A few words under the label on the sidebar cards. */
    hint: string;
    href: string;
    icon: LucideIcon;
    /** Paths that count as this item being open (defaults to href). */
    match?: string;
    /** A general shop page linked from the account (returns policy, help): left out of the Previous/Next order. */
    external?: boolean;
}

const GROUP_TITLES = ['Shopping', 'Settings'];

const groups = (): Item[][] => [
    [
        { label: 'My orders', hint: 'Track and return', href: route('account.orders'), icon: Package, match: '/account/orders' },
        { label: 'Saved items', hint: 'Pieces you like', href: route('saved.index'), icon: Heart },
        { label: 'Returns policy', hint: 'How returns work', href: route('pages.returns'), icon: RotateCcw, external: true },
        { label: 'Need help?', hint: 'FAQs and contact', href: route('pages.faq'), icon: LifeBuoy, external: true },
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

function useActive() {
    const path = usePage().url.split('?')[0];

    return (item: Item) => (item.match ? path.startsWith(item.match) : path === new URL(item.href).pathname);
}

/**
 * Previous and next account section, so customers can step through them
 * without the browser's back button. 'compact' is a pair of arrows with
 * "2 of 8" for beside the heading; 'full' names both neighbours, for the
 * foot of the page. Nothing shows on pages outside the sequence.
 */
export function AccountPager({ variant = 'full', className }: { variant?: 'compact' | 'full'; className?: string }) {
    const isActive = useActive();
    const sections = groups()
        .flat()
        .filter((item) => !item.external);
    const at = sections.findIndex(isActive);
    if (at === -1) return null;

    const previous = sections[at - 1];
    const next = sections[at + 1];

    if (variant === 'compact') {
        const arrow =
            'border-border bg-background hover:bg-secondary focus-visible:ring-ring grid size-9 place-items-center rounded-full border transition-colors outline-none focus-visible:ring-2';
        return (
            <nav aria-label="Account sections, previous and next" className={cn('flex items-center gap-2', className)}>
                {previous ? (
                    <Link href={previous.href} className={arrow} aria-label={`Previous: ${previous.label}`} title={previous.label}>
                        <ChevronLeft aria-hidden className="size-4" />
                    </Link>
                ) : (
                    <span aria-hidden className={cn(arrow, 'opacity-40')}>
                        <ChevronLeft className="size-4" />
                    </span>
                )}
                <span className="text-muted-foreground min-w-12 text-center text-sm tabular-nums">
                    {at + 1} of {sections.length}
                </span>
                {next ? (
                    <Link href={next.href} className={arrow} aria-label={`Next: ${next.label}`} title={next.label}>
                        <ChevronRight aria-hidden className="size-4" />
                    </Link>
                ) : (
                    <span aria-hidden className={cn(arrow, 'opacity-40')}>
                        <ChevronRight className="size-4" />
                    </span>
                )}
            </nav>
        );
    }

    const card =
        'bg-background rounded-tile group/pager hover:border-primary focus-visible:ring-ring flex items-center gap-3 border p-4 transition-colors outline-none focus-visible:ring-2';

    return (
        <nav aria-label="Account sections, previous and next" className={cn('grid gap-3 sm:grid-cols-2', className)}>
            {previous ? (
                <Link href={previous.href} rel="prev" className={card}>
                    <ChevronLeft
                        aria-hidden
                        className="text-muted-foreground group-hover/pager:text-primary size-5 shrink-0 transition-transform group-hover/pager:-translate-x-0.5"
                    />
                    <span className="min-w-0">
                        <span className="text-muted-foreground block text-xs">Previous</span>
                        <span className="block truncate font-medium">{previous.label}</span>
                    </span>
                </Link>
            ) : (
                <span className="hidden sm:block" />
            )}
            {next && (
                <Link href={next.href} rel="next" className={cn(card, 'justify-end text-right')}>
                    <span className="min-w-0">
                        <span className="text-muted-foreground block text-xs">Next</span>
                        <span className="block truncate font-medium">{next.label}</span>
                    </span>
                    <ChevronRight
                        aria-hidden
                        className="text-muted-foreground group-hover/pager:text-primary size-5 shrink-0 transition-transform group-hover/pager:translate-x-0.5"
                    />
                </Link>
            )}
        </nav>
    );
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
