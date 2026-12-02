/**
 * "Added to bag" feedback: a tile of the product arcs from where the shopper
 * pressed into the bag icon, shrinking as it goes and vanishing as it lands.
 * The bag takes the hit (knocked the way the tile was travelling, then
 * springing back) and a ring ripples out from it.
 *
 * Built on the Web Animations API, so it needs no animation library. It does
 * nothing for reduced-motion users or when no bag icon is on screen.
 */

const TILE = 112;
const LANDED = 40;
const DURATION = 520;
const SAMPLES = 28;
/** How far the path bows out sideways, as a share of the distance flown. */
const BOW = 0.45;
/** How far the bag is knocked on impact, in px. */
const KNOCK = 7;

interface Point {
    x: number;
    y: number;
}

export interface FlyToBagOptions {
    /** Where the tile starts: it pops out from the middle of this element. */
    from: Element;
    image: string | null;
    /** Background shown behind (or instead of) the image. */
    swatch: string;
}

const centre = (rect: DOMRect): Point => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });

function onScreen(rect: DOMRect): boolean {
    return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < innerHeight && rect.right > 0 && rect.left < innerWidth;
}

/** The bag link the shopper can see: the header icon on larger screens, the bottom menu on phones. */
function visibleBag(): HTMLElement | null {
    const bag = new URL(route('cart.index'), location.href).href;
    const links = [...document.querySelectorAll<HTMLAnchorElement>('a[href]')].filter((link) => link.href === bag);

    return links.find((link) => onScreen(link.getBoundingClientRect())) ?? null;
}

/** A point on the quadratic curve from a to b that bows clockwise around c. */
function along(a: Point, c: Point, b: Point, t: number): Point {
    const u = 1 - t;

    return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y };
}

function tile(start: Point, image: string | null, swatch: string): HTMLElement {
    const el = document.createElement('div');
    el.setAttribute('aria-hidden', 'true');
    Object.assign(el.style, {
        position: 'fixed',
        left: `${start.x - TILE / 2}px`,
        top: `${start.y - TILE / 2}px`,
        width: `${TILE}px`,
        height: `${TILE}px`,
        zIndex: '90',
        pointerEvents: 'none',
        borderRadius: 'var(--radius-tile, 1rem)',
        background: image ? `${swatch} center / cover no-repeat url("${image.replace(/"/g, '%22')}")` : swatch,
        boxShadow: 'var(--shadow-float, 0 12px 32px rgb(0 0 0 / 0.18))',
        willChange: 'transform, opacity',
    });

    return el;
}

function ripple(bag: DOMRect): void {
    const ring = document.createElement('div');
    ring.setAttribute('aria-hidden', 'true');
    Object.assign(ring.style, {
        position: 'fixed',
        left: `${bag.left}px`,
        top: `${bag.top}px`,
        width: `${bag.width}px`,
        height: `${bag.height}px`,
        zIndex: '90',
        pointerEvents: 'none',
        borderRadius: '9999px',
        border: '1.5px solid var(--primary)',
    });
    document.body.append(ring);
    ring.animate(
        [
            { transform: 'scale(1)', opacity: 0.8 },
            { transform: 'scale(2.2)', opacity: 0 },
        ],
        { duration: 500, easing: 'cubic-bezier(0, 0, 0.58, 1)' },
    ).finished.finally(() => ring.remove());
}

/** Knock the bag along the tile's last heading, then let it settle like a spring. */
function knock(bag: HTMLElement, heading: Point): void {
    const length = Math.hypot(heading.x, heading.y) || 1;
    const x = (heading.x / length) * KNOCK;
    const y = (heading.y / length) * KNOCK;
    const at = (k: number) => ({ transform: `translate(${x * k}px, ${y * k}px)` });

    bag.animate([at(0), at(1), at(-0.55), at(0.3), at(-0.14), at(0.05), at(0)], { duration: 650, easing: 'ease-out' });
}

export async function flyToBag({ from, image, swatch }: FlyToBagOptions): Promise<void> {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const bag = visibleBag();
    if (!bag) return;

    const start = centre(from.getBoundingClientRect());
    const end = centre(bag.getBoundingClientRect());
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    // Bow the path clockwise: up and out before it drops into the bag.
    const control = { x: start.x + dx / 2 + dy * BOW, y: start.y + dy / 2 - dx * BOW };

    const el = tile(start, image, swatch);
    document.body.append(el);

    const frames: Keyframe[] = Array.from({ length: SAMPLES + 1 }, (_, i) => {
        const t = i / SAMPLES;
        const p = along(start, control, end, t);
        const scale = 1 + (LANDED / TILE - 1) * t;

        return {
            offset: t,
            transform: `translate(${p.x - start.x}px, ${p.y - start.y}px) rotate(${t * 14}deg) scale(${scale})`,
            opacity: t < 0.92 ? 1 : 1 - (t - 0.92) / 0.08,
        };
    });

    try {
        // A quick pop out of the button, then the flight: slow to leave, fast to land.
        await el.animate(
            [
                { transform: 'scale(0.6)', opacity: 0 },
                { transform: 'scale(1)', opacity: 1 },
            ],
            {
                duration: 160,
                easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
            },
        ).finished;
        await el.animate(frames, { duration: DURATION, easing: 'cubic-bezier(0.74, 0.18, 0.93, 0.69)', fill: 'forwards' }).finished;
    } finally {
        el.remove();
    }

    const before = along(start, control, end, 0.9);
    knock(bag, { x: end.x - before.x, y: end.y - before.y });
    ripple(bag.getBoundingClientRect());
}
