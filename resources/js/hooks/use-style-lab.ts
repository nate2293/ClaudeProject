import { useCallback, useState } from 'react';

export type Shape = 'soft' | 'sharp';
export type Depth = 'soft' | 'flat' | 'layered';

export interface LabStyle {
    shape: Shape;
    depth: Depth;
}

const STORAGE_KEY = 'loom-lane-style';
const DEFAULT_STYLE: LabStyle = { shape: 'soft', depth: 'soft' };

const SHAPES: Shape[] = ['soft', 'sharp'];
const DEPTHS: Depth[] = ['soft', 'flat', 'layered'];

function load(): LabStyle {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<LabStyle>;
        return {
            shape: SHAPES.includes(saved.shape as Shape) ? (saved.shape as Shape) : DEFAULT_STYLE.shape,
            depth: DEPTHS.includes(saved.depth as Depth) ? (saved.depth as Depth) : DEFAULT_STYLE.depth,
        };
    } catch {
        return DEFAULT_STYLE;
    }
}

/** Set the shape and depth tokens (see "Shape and depth" in app.css) on <html>. The defaults remove the attribute. */
function apply({ shape, depth }: LabStyle) {
    const root = document.documentElement;
    if (shape === 'soft') delete root.dataset.shape;
    else root.dataset.shape = shape;
    if (depth === 'soft') delete root.dataset.depth;
    else root.dataset.depth = depth;
}

/** Apply the saved style before React renders, so the page doesn't flash the default. */
export function initializeStyle() {
    if (typeof document !== 'undefined') apply(load());
}

/** The Style lab's current choice and a setter that saves and applies it. */
export function useStyleLab() {
    const [style, setStyle] = useState<LabStyle>(load);

    const update = useCallback((change: Partial<LabStyle>) => {
        setStyle((current) => {
            const next = { ...current, ...change };
            apply(next);
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
            } catch {
                // Not remembered; the change still applies to this page.
            }
            return next;
        });
    }, []);

    return { style, update, reset: () => update(DEFAULT_STYLE) };
}
