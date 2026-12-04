import { cn } from '@/lib/utils';
import { type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { type LucideIcon, Leaf, RotateCcw, Ruler, Shirt, Sparkles, Truck } from 'lucide-react';
import { type ReactNode } from 'react';

interface RibbonItem {
    label: string;
    href: string;
    icon?: LucideIcon;
}

/**
 * Two ribbons crossing at an angle, drifting opposite ways: the cloths the
 * collection is made from on one, the departments and the shop's promises on
 * the other. Adapted from a Motion "ribbon logos" section in the shop's
 * colours; links pause the ribbon they're in on hover or focus.
 */
export function CrossedRibbons({ cloths }: { cloths: string[] }) {
    const { navigation, shop } = usePage<SharedData>().props;

    const top: RibbonItem[] = cloths.map((cloth) => ({ label: cloth, href: route('shop.index', { q: cloth.replace('TENCEL™ ', '') }), icon: Leaf }));
    const bottom: RibbonItem[] = [
        ...navigation.map((link) => ({ label: `Shop ${link.label}`, href: link.href, icon: Shirt })),
        { label: 'Made to last', href: route('pages.about'), icon: Sparkles },
        { label: `Free returns, ${shop.returnDays} days`, href: route('pages.returns'), icon: RotateCcw },
        { label: 'Free UK delivery', href: route('pages.delivery'), icon: Truck },
        { label: 'Find your size', href: route('pages.size-guide'), icon: Ruler },
    ];

    if (top.length === 0) return null;

    return (
        <section aria-label="Cloths and departments" className="overflow-hidden pt-20 pb-8 sm:pt-24 sm:pb-10">
            <Ribbon className="bg-primary text-primary-foreground translate-y-1/2 rotate-[7deg]" items={top} label="Cloths we use" />
            <Ribbon className="bg-background text-foreground -translate-y-1/2 -rotate-[7deg]" items={bottom} label="Shop and promises" reverse />
        </section>
    );
}

function Ribbon({ items, label, reverse = false, className }: { items: RibbonItem[]; label: string; reverse?: boolean; className?: string }) {
    const copy = (index: number): ReactNode => (
        <ul
            key={index}
            aria-hidden={index > 0 || undefined}
            className={cn(
                'flex shrink-0 items-center px-2 group-focus-within/ribbon:[animation-play-state:paused] group-hover/ribbon:[animation-play-state:paused] motion-reduce:animate-none',
                reverse ? 'animate-[ribbon-reverse_60s_linear_infinite]' : 'animate-[ribbon_60s_linear_infinite]',
            )}
        >
            {items.map(({ label: text, href, icon: Icon }) => (
                <li key={text}>
                    <Link
                        href={href}
                        tabIndex={index > 0 ? -1 : undefined}
                        className="focus-visible:ring-ring flex items-center justify-center gap-3 px-5 py-4 whitespace-nowrap transition-colors outline-none hover:bg-current/10 focus-visible:ring-2 focus-visible:ring-inset md:py-5"
                    >
                        {Icon && <Icon aria-hidden className="size-6 md:size-7" strokeWidth={1.5} />}
                        <span className="font-display text-xl font-semibold tracking-wide uppercase md:text-2xl">{text}</span>
                    </Link>
                </li>
            ))}
        </ul>
    );

    return (
        <div role="region" aria-label={label} className={cn('group/ribbon border-foreground relative flex scale-110 border-y-4', className)}>
            {[0, 1, 2].map(copy)}
        </div>
    );
}
