import { openStylist } from '@/components/shop/stylist-widget';
import CartIcon from '@/components/ui/cart-icon';
import HomeIcon from '@/components/ui/home-icon';
import MagnifierIcon from '@/components/ui/magnifier-icon';
import type { AnimatedIconHandle, AnimatedIconProps } from '@/components/ui/types';
import UserIcon from '@/components/ui/user-icon';
import { primaryNav } from '@/data/storefront';
import { useAnimatedIcon } from '@/hooks/use-animated-icon';
import { type Appearance, useAppearance } from '@/hooks/use-appearance';
import { cn, isCurrentUrl } from '@/lib/utils';
import { type SharedData } from '@/types';
import { Link, router, usePage } from '@inertiajs/react';
import { type LucideIcon, Menu, Monitor, Moon, Search, Sun, X } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig, type Variants } from 'motion/react';
import { type ComponentType, type FormEvent, type ReactNode, type RefAttributes, useEffect, useId, useRef, useState } from 'react';

const themes: { key: Appearance; label: string; icon: LucideIcon }[] = [
    { key: 'light', label: 'Light', icon: Sun },
    { key: 'dark', label: 'Dark', icon: Moon },
    { key: 'system', label: 'System', icon: Monitor },
];

// The panel grows up out of the toolbar, then its contents drop in one after another;
// closing runs the other way round.
const menuVariants: Variants = {
    open: { scale: 1, transition: { when: 'beforeChildren', staggerChildren: 0.03 } },
    closed: { scale: 0, transition: { when: 'afterChildren', staggerChildren: 0.02, staggerDirection: -1 } },
};

const itemVariants: Variants = {
    open: { y: 0, opacity: 1 },
    closed: { y: -15, opacity: 0 },
};

const iconVariants: Variants = {
    initial: { rotate: 180, opacity: 0 },
    animate: { rotate: 0, opacity: 1 },
    exit: { rotate: -180, opacity: 0 },
};

const menuLink =
    'text-muted-foreground hover:text-primary focus-visible:ring-ring block rounded-sm py-0.5 text-sm transition-colors focus-visible:ring-2 focus-visible:outline-none aria-[current=page]:text-foreground aria-[current=page]:font-medium';

/** One column of the menu: a heading and its links, each dropping in on open. */
function Column({ title, children }: { title: string; children: ReactNode }) {
    return (
        <div className="flex min-w-0 flex-col gap-2">
            <motion.h2 variants={itemVariants} className="mb-1 text-sm font-semibold">
                {title}
            </motion.h2>
            {children}
        </div>
    );
}

const Item = ({ children }: { children: ReactNode }) => <motion.div variants={itemVariants}>{children}</motion.div>;

type AnimatedIcon = ComponentType<AnimatedIconProps & RefAttributes<AnimatedIconHandle>>;

/**
 * A labelled icon in the toolbar: a link, or a button for things that open the
 * menu. An animated icon (from itshover) plays when the whole item is hovered,
 * tapped or focused, not just the icon itself.
 */
function ToolbarItem({
    label,
    icon: Icon,
    animatedIcon: Animated,
    href,
    onClick,
    active,
    badge,
}: {
    label: string;
    icon?: LucideIcon;
    animatedIcon?: AnimatedIcon;
    href?: string;
    onClick?: () => void;
    active?: boolean;
    badge?: number;
}) {
    const className = cn(
        'focus-visible:ring-ring hover:text-primary relative flex w-12 flex-col items-center gap-1 rounded-md py-1 text-sm transition-colors focus-visible:ring-2 focus-visible:outline-none',
        active ? 'text-foreground' : 'text-muted-foreground',
    );
    const { ref: iconRef, triggers: iconTriggers } = useAnimatedIcon();
    const triggers = Animated ? iconTriggers : {};

    const inner = (
        <>
            {Animated ? (
                <Animated ref={iconRef} size={20} strokeWidth={1.75} className="pointer-events-none size-5" />
            ) : (
                Icon && <Icon className="size-5" strokeWidth={1.75} aria-hidden />
            )}
            <span className={cn('text-xs', active && 'font-medium')}>{label}</span>
            {badge ? (
                <span className="bg-foreground text-background absolute -top-0.5 right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] leading-none font-semibold tabular-nums">
                    {badge > 9 ? '9+' : badge}
                    <span className="sr-only"> {badge === 1 ? 'item' : 'items'}</span>
                </span>
            ) : null}
        </>
    );

    return href ? (
        <Link href={href} aria-current={active ? 'page' : undefined} className={className} {...triggers}>
            {inner}
        </Link>
    ) : (
        <button type="button" onClick={onClick} className={className} {...triggers}>
            {inner}
        </button>
    );
}

/**
 * The shop's navigation on phones and tablets (where the header capsule doesn't
 * fit): a floating toolbar with Home, Search, Cart and Account, and a menu
 * button that grows a panel of every department, help page, account link and
 * the theme switch out of the toolbar.
 *
 * Escape, tapping outside or going to another page closes the menu, and focus
 * goes back to the menu button. Reduced-motion users get it without the movement.
 */
export function ShopBottomMenu() {
    const { props, url } = usePage<SharedData>();
    const { auth, cart, navigation, shop, saved } = props;
    const { appearance, updateAppearance } = useAppearance();
    const [open, setOpen] = useState(false);
    const [q, setQ] = useState('');
    const container = useRef<HTMLDivElement>(null);
    const toggle = useRef<HTMLButtonElement>(null);
    const searchBox = useRef<HTMLInputElement>(null);
    const focusSearch = useRef(false);
    const panelId = useId();
    const links = primaryNav(navigation);

    const close = (returnFocus = false) => {
        setOpen(false);
        if (returnFocus) toggle.current?.focus();
    };

    // Close on tap outside, Escape and navigation.
    useEffect(() => {
        const onPointerDown = (event: PointerEvent) => {
            if (!container.current?.contains(event.target as Node)) setOpen(false);
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && container.current?.contains(document.activeElement)) close(true);
        };
        document.addEventListener('pointerdown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        const stopListening = router.on('navigate', () => setOpen(false));
        return () => {
            document.removeEventListener('pointerdown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
            stopListening();
        };
    }, []);

    // Tell the rest of the page the menu is open (the stylist button steps aside while it is).
    useEffect(() => {
        const root = document.documentElement;
        if (open) root.dataset.navMenuOpen = '';
        else delete root.dataset.navMenuOpen;
        return () => {
            delete root.dataset.navMenuOpen;
        };
    }, [open]);

    // "Search" opens the menu with the cursor in the search box.
    useEffect(() => {
        if (!open || !focusSearch.current) return;
        focusSearch.current = false;
        const frame = requestAnimationFrame(() => searchBox.current?.focus());
        return () => cancelAnimationFrame(frame);
    }, [open]);

    const search = (event: FormEvent) => {
        event.preventDefault();
        if (!q.trim()) return;
        router.get(route('shop.index'), { q: q.trim() });
    };

    return (
        <MotionConfig reducedMotion="user">
            <div
                ref={container}
                className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-40 flex justify-center px-3 lg:hidden"
            >
                <motion.nav
                    aria-label="Shop menu"
                    initial={false}
                    animate={open ? 'open' : 'closed'}
                    className="border-border bg-background/95 rounded-tile shadow-float relative flex items-stretch border backdrop-blur-xl"
                >
                    <button
                        ref={toggle}
                        type="button"
                        aria-expanded={open}
                        aria-controls={panelId}
                        aria-label={open ? 'Close menu' : 'Menu'}
                        onClick={() => setOpen((was) => !was)}
                        className="bg-primary text-primary-foreground focus-visible:ring-ring rounded-l-[inherit] px-4 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
                    >
                        <motion.span whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} className="block">
                            <AnimatePresence mode="wait" initial={false}>
                                <motion.span
                                    key={open ? 'close' : 'open'}
                                    className="block"
                                    variants={iconVariants}
                                    initial="initial"
                                    animate="animate"
                                    exit="exit"
                                    transition={{ duration: 0.125, ease: 'linear' }}
                                >
                                    {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
                                </motion.span>
                            </AnimatePresence>
                        </motion.span>
                    </button>

                    <div className="flex gap-3 px-4 py-2 sm:gap-6 sm:px-6">
                        <ToolbarItem label="Home" animatedIcon={HomeIcon} href={route('home')} active={url === '/'} />
                        <ToolbarItem
                            label="Search"
                            animatedIcon={MagnifierIcon}
                            onClick={() => {
                                focusSearch.current = true;
                                setOpen(true);
                                searchBox.current?.focus();
                            }}
                        />
                        <ToolbarItem
                            label="Cart"
                            animatedIcon={CartIcon}
                            href={route('cart.index')}
                            badge={cart.count}
                            active={url.startsWith('/cart')}
                        />
                        <ToolbarItem
                            label={auth.user ? 'Account' : 'Sign in'}
                            animatedIcon={UserIcon}
                            href={auth.user ? route('account.orders') : route('login', { return: url })}
                            active={url.startsWith('/account')}
                        />
                    </div>

                    {/* The menu, grown out of the toolbar from the bottom. */}
                    <motion.div
                        id={panelId}
                        role="region"
                        aria-label="Menu"
                        inert={!open}
                        variants={menuVariants}
                        style={{ transformOrigin: 'bottom', x: '-50%' }}
                        className="border-border bg-background rounded-tile shadow-float absolute bottom-[calc(100%+0.75rem)] left-1/2 w-[calc(100vw-1.5rem)] max-w-lg border p-6"
                    >
                        <motion.form variants={itemVariants} role="search" onSubmit={search} className="relative mb-6">
                            <label htmlFor={`${panelId}-search`} className="sr-only">
                                Search the shop
                            </label>
                            <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" aria-hidden />
                            <input
                                ref={searchBox}
                                id={`${panelId}-search`}
                                type="search"
                                value={q}
                                onChange={(event) => setQ(event.target.value)}
                                placeholder="Jumpers, linen, navy…"
                                enterKeyHint="search"
                                className="bg-secondary/60 border-border focus:ring-ring w-full rounded-md border py-2.5 pr-3 pl-9 text-[15px] outline-none focus:ring-2"
                            />
                        </motion.form>

                        <div className="grid grid-cols-3 gap-4">
                            <Column title="Shop">
                                {links.map((link) => (
                                    <Item key={link.label}>
                                        <Link
                                            href={link.href}
                                            aria-current={isCurrentUrl(link.href, url) ? 'page' : undefined}
                                            className={cn(menuLink, link.label === 'Sale' && 'text-brand')}
                                        >
                                            {link.label}
                                        </Link>
                                    </Item>
                                ))}
                            </Column>

                            <Column title="Help">
                                {[
                                    { label: 'FAQs', href: route('pages.faq') },
                                    { label: 'Delivery', href: route('pages.delivery') },
                                    { label: 'Returns', href: route('pages.returns') },
                                    { label: 'Size guide', href: route('pages.size-guide') },
                                    { label: 'Contact us', href: route('pages.contact') },
                                ].map((link) => (
                                    <Item key={link.label}>
                                        <Link href={link.href} aria-current={isCurrentUrl(link.href, url) ? 'page' : undefined} className={menuLink}>
                                            {link.label}
                                        </Link>
                                    </Item>
                                ))}
                                {shop.stylistEnabled && (
                                    <Item>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                close();
                                                openStylist();
                                            }}
                                            className={cn(menuLink, 'text-left')}
                                        >
                                            AI stylist
                                        </button>
                                    </Item>
                                )}
                            </Column>

                            <Column title="Account">
                                {auth.user ? (
                                    <>
                                        <Item>
                                            <Link href={route('account.orders')} className={menuLink}>
                                                My orders
                                            </Link>
                                        </Item>
                                        <Item>
                                            <Link href={route('saved.index')} className={menuLink}>
                                                Saved{saved.length > 0 && ` (${saved.length})`}
                                            </Link>
                                        </Item>
                                        <Item>
                                            <Link href={route('profile.edit')} className={menuLink}>
                                                My account
                                            </Link>
                                        </Item>
                                        <Item>
                                            <Link href={route('logout')} method="post" as="button" className={cn(menuLink, 'text-brand text-left')}>
                                                Sign out
                                            </Link>
                                        </Item>
                                    </>
                                ) : (
                                    <>
                                        <Item>
                                            <Link href={route('login', { return: url })} className={menuLink}>
                                                Sign in
                                            </Link>
                                        </Item>
                                        <Item>
                                            <Link href={route('register', { return: url })} className={menuLink}>
                                                Create account
                                            </Link>
                                        </Item>
                                        <Item>
                                            <Link href={route('saved.index')} className={menuLink}>
                                                Saved{saved.length > 0 && ` (${saved.length})`}
                                            </Link>
                                        </Item>
                                    </>
                                )}
                            </Column>
                        </div>

                        <motion.div
                            variants={itemVariants}
                            role="radiogroup"
                            aria-label="Theme"
                            className="border-border mt-6 flex gap-1 border-t pt-4"
                        >
                            {themes.map(({ key, label, icon: Icon }) => (
                                <button
                                    key={key}
                                    type="button"
                                    role="radio"
                                    aria-checked={appearance === key}
                                    onClick={() => updateAppearance(key)}
                                    className={cn(
                                        'focus-visible:ring-ring flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm transition-colors focus-visible:ring-2 focus-visible:outline-none',
                                        appearance === key
                                            ? 'bg-secondary text-foreground font-medium'
                                            : 'text-muted-foreground hover:bg-secondary/50',
                                    )}
                                >
                                    <Icon className="size-4" aria-hidden />
                                    {label}
                                </button>
                            ))}
                        </motion.div>
                    </motion.div>
                </motion.nav>
            </div>
        </MotionConfig>
    );
}
