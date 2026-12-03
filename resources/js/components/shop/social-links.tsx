import { type SocialLinks as Links } from '@/types';
import Facebook01Icon from '@hugeicons/core-free-icons/Facebook01Icon';
import InstagramIcon from '@hugeicons/core-free-icons/InstagramIcon';
import PinterestIcon from '@hugeicons/core-free-icons/PinterestIcon';
import TiktokIcon from '@hugeicons/core-free-icons/TiktokIcon';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';

const NETWORKS: Record<keyof Links, { name: string; icon: IconSvgElement; fill: string }> = {
    instagram: {
        name: 'Instagram',
        icon: InstagramIcon,
        fill: 'radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285aeb 90%)',
    },
    tiktok: { name: 'TikTok', icon: TiktokIcon, fill: '#010101' },
    pinterest: { name: 'Pinterest', icon: PinterestIcon, fill: '#e60023' },
    facebook: { name: 'Facebook', icon: Facebook01Icon, fill: '#1877f2' },
};

/**
 * Round social icons: on hover or keyboard focus each fills from below with
 * its network's colour while the icon turns white and spins once. Only
 * networks with a link configured are shown.
 */
export function SocialLinks({ links }: { links: Links }) {
    const shown = (Object.keys(NETWORKS) as (keyof Links)[]).filter((key) => links[key]);
    if (shown.length === 0) return null;

    return (
        <ul className="flex flex-wrap gap-3" aria-label="Follow us">
            {shown.map((key) => {
                const { name, icon, fill } = NETWORKS[key];
                return (
                    <li key={key}>
                        <a
                            href={links[key]}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group border-border bg-background text-foreground focus-visible:ring-ring focus-visible:ring-offset-background relative isolate grid size-11 place-items-center overflow-hidden rounded-full border outline-none focus-visible:ring-[3px] focus-visible:ring-offset-2"
                        >
                            {/* The colour that rises to fill the circle. */}
                            <span
                                aria-hidden
                                className="absolute inset-0 -z-10 translate-y-full transition-transform duration-500 group-hover:translate-y-0 group-focus-visible:translate-y-0 motion-reduce:transition-none"
                                style={{ background: fill }}
                            />
                            <HugeiconsIcon
                                icon={icon}
                                size={20}
                                strokeWidth={1.8}
                                aria-hidden
                                className="transition-[color,transform] duration-500 group-hover:[transform:rotateY(360deg)] group-hover:text-white group-focus-visible:[transform:rotateY(360deg)] group-focus-visible:text-white motion-reduce:transition-none motion-reduce:group-hover:[transform:none] motion-reduce:group-focus-visible:[transform:none]"
                            />
                            <span className="sr-only">{name} (opens in a new tab)</span>
                        </a>
                    </li>
                );
            })}
        </ul>
    );
}
