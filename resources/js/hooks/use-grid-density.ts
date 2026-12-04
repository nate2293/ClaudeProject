import { useEffect, useState } from 'react';

export type GridDensity = 'large' | 'standard' | 'compact';

const KEY = 'grid-density';
const DENSITIES: GridDensity[] = ['large', 'standard', 'compact'];

/** Columns for each density, from phones up. */
export const densityColumns: Record<GridDensity, string> = {
    large: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
    standard: 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4',
    compact: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5',
};

/** How many products across the shop grid shows, remembered on this device. */
export function useGridDensity() {
    const [density, setDensity] = useState<GridDensity>('standard');

    useEffect(() => {
        try {
            const saved = localStorage.getItem(KEY) as GridDensity | null;
            if (saved && DENSITIES.includes(saved)) setDensity(saved);
        } catch {
            // Storage blocked: the standard grid.
        }
    }, []);

    const update = (next: GridDensity) => {
        setDensity(next);
        try {
            localStorage.setItem(KEY, next);
        } catch {
            // Not remembered; applies to this page view.
        }
    };

    return [density, update] as const;
}
