import { formatPrice } from '@/lib/format';
import { cn } from '@/lib/utils';
import { type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { Leaf, type LucideIcon, RotateCcw, Ruler, Sparkles, Truck, X } from 'lucide-react';
import { useEffect, useState } from 'react';

const DISMISSED_KEY = 'announcements-dismissed';

interface Announcement {
    icon: LucideIcon;
    text: string;
    href: string;
}

/**
 * A ribbon of shop news drifting across the top of every page (adapted from
 * a Motion "ribbon logos" strip: one straight ribbon, the shop's colours,
 * real messages instead of logos). Pointing at it pauses it so links can be
 * clicked; the ✕ hides it for this visitor. Reduced-motion users get a still
 * row they can scroll.
 */
export function AnnouncementBar() {
    const { shop, navigation } = usePage<SharedData>().props;
    const [hidden, setHidden] = useState(false);

    useEffect(() => {
        try {
            setHidden(localStorage.getItem(DISMISSED_KEY) === '1');
        } catch {
            // Storage blocked: just show it.
        }
    }, []);

    const kids = navigation.find((link) => link.label === 'Kids');
    const announcements: Announcement[] = [
        { icon: Truck, text: `Free UK delivery over ${formatPrice(shop.freeShippingThreshold)}`, href: route('pages.delivery') },
        { icon: RotateCcw, text: `Free returns within ${shop.returnDays} days`, href: route('pages.returns') },
        ...(kids ? [{ icon: Sparkles, text: 'New: the kids’ collection', href: kids.href }] : []),
        { icon: Leaf, text: 'Natural cloth, made to last', href: route('pages.about') },
        { icon: Ruler, text: 'Find your size in seconds', href: route('pages.size-guide') },
    ];

    if (hidden) return null;

    const dismiss = () => {
        setHidden(true);
        try {
            localStorage.setItem(DISMISSED_KEY, '1');
        } catch {
            // Not remembered; hidden for this page view.
        }
    };

    // Three copies side by side, each sliding one copy's width, so the ribbon never shows a gap.
    const copy = (index: number) => (
        <ul
            key={index}
            aria-hidden={index > 0 || undefined}
            className="flex shrink-0 animate-[ribbon_45s_linear_infinite] items-center px-2 group-focus-within/ribbon:[animation-play-state:paused] group-hover/ribbon:[animation-play-state:paused] motion-reduce:animate-none"
        >
            {announcements.map(({ icon: Icon, text, href }) => (
                <li key={text}>
                    <Link
                        href={href}
                        tabIndex={index > 0 ? -1 : undefined}
                        className="hover:bg-primary-foreground/10 focus-visible:ring-primary-foreground flex items-center gap-2.5 px-5 py-2 whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset"
                    >
                        <Icon aria-hidden className="size-4" strokeWidth={1.75} />
                        <span className="text-xs font-semibold tracking-wider uppercase">{text}</span>
                    </Link>
                </li>
            ))}
        </ul>
    );

    return (
        <section
            aria-label="Announcements"
            className={cn('group/ribbon bg-primary text-primary-foreground border-foreground relative flex border-y-2')}
        >
            <div className="flex overflow-hidden motion-reduce:overflow-x-auto">{[0, 1, 2].map(copy)}</div>
            <button
                type="button"
                onClick={dismiss}
                aria-label="Hide announcements"
                className="bg-primary hover:bg-primary-foreground/10 focus-visible:ring-primary-foreground absolute inset-y-0 right-0 grid w-10 place-items-center border-l border-current/20 outline-none focus-visible:ring-2 focus-visible:ring-inset"
            >
                <X aria-hidden className="size-4" />
            </button>
        </section>
    );
}
