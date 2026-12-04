import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ShiftTab } from '@/components/ui/shift-tab';
import { type GridDensity } from '@/hooks/use-grid-density';
import { cn } from '@/lib/utils';
import type { CatalogueFacets, CatalogueFilters } from '@/types/shop';
import { router } from '@inertiajs/react';
import { ChevronDown, Grid2x2, Grid3x3, Square, X } from 'lucide-react';
import { type FormEvent, useId, useState } from 'react';

const densityOptions: { value: GridDensity; label: string; icon: typeof Square }[] = [
    { value: 'large', label: 'Large: fewer across', icon: Square },
    { value: 'standard', label: 'Standard', icon: Grid2x2 },
    { value: 'compact', label: 'Compact: more across', icon: Grid3x3 },
];

const sortOptions: { value: CatalogueFilters['sort']; label: string }[] = [
    { value: 'featured', label: 'Featured' },
    { value: 'newest', label: 'Newest' },
    { value: 'price-asc', label: 'Price: low to high' },
    { value: 'price-desc', label: 'Price: high to low' },
    { value: 'rating', label: 'Top rated' },
];

interface CatalogueToolbarProps {
    /** URL of the listing being filtered (all products or a category). */
    baseUrl: string;
    filters: CatalogueFilters;
    types: string[];
    facets: CatalogueFacets;
    total: number;
    density?: GridDensity;
    onDensityChange?: (density: GridDensity) => void;
}

/** Serialise filters into a clean query string, dropping defaults and empty values. */
function toQuery(filters: CatalogueFilters): Record<string, string | number> {
    const query: Record<string, string | number> = {};

    if (filters.q) query.q = filters.q;
    if (filters.type) query.type = filters.type;
    if (filters.sale) query.sale = 1;
    if (filters.sort !== 'featured') query.sort = filters.sort;
    if (filters.colour) query.colour = filters.colour;
    if (filters.size) query.size = filters.size;
    if (filters.min !== null) query.min = filters.min;
    if (filters.max !== null) query.max = filters.max;

    return query;
}

export function CatalogueToolbar({ baseUrl, filters, types, facets, total, density, onDensityChange }: CatalogueToolbarProps) {
    function apply(changes: Partial<CatalogueFilters>) {
        // Changing any filter resets pagination by omitting `page`.
        router.get(baseUrl, toQuery({ ...filters, ...changes }), { preserveState: true, preserveScroll: true, replace: true });
    }

    return (
        <div className="mb-8 flex flex-col gap-4 border-b pb-6 lg:flex-row lg:flex-wrap lg:items-start lg:justify-between">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-3 pt-1" role="group" aria-label="Filter products">
                <FilterPill active={!filters.type} onClick={() => apply({ type: null })}>
                    Everything
                </FilterPill>
                {types.map((type) => (
                    <FilterPill key={type} active={filters.type === type} onClick={() => apply({ type })}>
                        {type}
                    </FilterPill>
                ))}

                <span className="bg-border mx-1 hidden h-5 w-px sm:block" aria-hidden />

                <FilterPill active={filters.sale} onClick={() => apply({ sale: !filters.sale })}>
                    Reduced only
                </FilterPill>

                {filters.q && (
                    <button
                        type="button"
                        onClick={() => apply({ q: null })}
                        className="bg-muted hover:bg-accent rounded-pill inline-flex items-center gap-1.5 px-3 py-1.5 text-sm"
                    >
                        Search: {filters.q}
                        <X className="size-3.5" aria-label="Clear search" />
                    </button>
                )}
            </div>

            <FiltersPanel filters={filters} facets={facets} apply={apply} />

            <div className="flex items-center justify-between gap-4 lg:justify-end">
                <p className="text-muted-foreground text-sm" aria-live="polite">
                    {total} {total === 1 ? 'product' : 'products'}
                </p>

                {density && onDensityChange && (
                    <div role="radiogroup" aria-label="Products across" className="flex items-center gap-2 pt-1">
                        {densityOptions.map(({ value, label, icon: Icon }) => (
                            <ShiftTab
                                key={value}
                                role="radio"
                                aria-checked={density === value}
                                aria-label={label}
                                title={label}
                                selected={density === value}
                                onClick={() => onDensityChange(value)}
                                className="px-2 py-1.5"
                            >
                                <Icon aria-hidden className="size-4" />
                            </ShiftTab>
                        ))}
                    </div>
                )}

                <Select value={filters.sort} onValueChange={(value) => apply({ sort: value as CatalogueFilters['sort'] })}>
                    <SelectTrigger className="w-48" aria-label="Sort products">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent align="end">
                        {sortOptions.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                                {option.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
        </div>
    );
}

/** A toggle button; `aria-pressed` tells assistive technology which filters are on. */
/** A filter in the shared shift-highlight tab style; pressed when it's on. */
function FilterPill({ active, className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { active: boolean }) {
    return <ShiftTab selected={active} aria-pressed={active} wrapperClassName={className} className="py-1.5" {...props} />;
}

/** How many of the colour, size and price filters are on. */
function countActive(filters: CatalogueFilters): number {
    return [filters.colour, filters.size, filters.min ?? filters.max].filter((value) => value !== null && value !== undefined).length;
}

/**
 * Colour, size and price, in a panel that opens under the type filters (open
 * by default when any of them is on). Colours and sizes come from the
 * products in view, so every option leads somewhere.
 */
function FiltersPanel({
    filters,
    facets,
    apply,
}: {
    filters: CatalogueFilters;
    facets: CatalogueFacets;
    apply: (changes: Partial<CatalogueFilters>) => void;
}) {
    const active = countActive(filters);
    const [open, setOpen] = useState(active > 0);
    const id = useId();

    if (!facets.colours.length && !facets.sizes.length && !facets.priceRange) return null;

    return (
        <div className="w-full lg:order-last">
            <div className="flex flex-wrap items-center gap-3">
                <button
                    type="button"
                    onClick={() => setOpen((value) => !value)}
                    aria-expanded={open}
                    aria-controls={`${id}-panel`}
                    className="hover:text-foreground focus-visible:ring-ring inline-flex items-center gap-1.5 rounded-sm text-sm font-medium focus-visible:ring-2 focus-visible:outline-none"
                >
                    Colour, size &amp; price{active > 0 && ` (${active})`}
                    <ChevronDown aria-hidden className={cn('size-4 transition-transform motion-reduce:transition-none', open && 'rotate-180')} />
                </button>
                {active > 0 && (
                    <button
                        type="button"
                        onClick={() => apply({ colour: null, size: null, min: null, max: null })}
                        className="text-muted-foreground hover:text-foreground focus-visible:ring-ring rounded-sm text-sm underline underline-offset-4 focus-visible:ring-2 focus-visible:outline-none"
                    >
                        Clear filters
                    </button>
                )}
            </div>

            {open && (
                <div id={`${id}-panel`} className="mt-4 grid gap-6 sm:grid-cols-[1fr_1fr_auto]">
                    {facets.colours.length > 0 && (
                        <fieldset>
                            <legend className="text-muted-foreground mb-2 text-sm">Colour</legend>
                            <div className="flex flex-wrap gap-2">
                                {facets.colours.map((colour) => {
                                    const selected = filters.colour === colour.name;
                                    return (
                                        <button
                                            key={colour.name}
                                            type="button"
                                            aria-pressed={selected}
                                            onClick={() => apply({ colour: selected ? null : colour.name })}
                                            className={cn(
                                                'rounded-pill focus-visible:ring-ring inline-flex items-center gap-2 border py-1 pr-3 pl-1.5 text-sm transition-colors focus-visible:ring-2 focus-visible:outline-none',
                                                selected ? 'border-foreground bg-foreground text-background' : 'hover:border-foreground/40',
                                            )}
                                        >
                                            <span
                                                aria-hidden
                                                className="size-4 rounded-full ring-1 ring-black/15 ring-inset"
                                                style={{ backgroundColor: colour.hex }}
                                            />
                                            {colour.name}
                                        </button>
                                    );
                                })}
                            </div>
                        </fieldset>
                    )}

                    {facets.sizes.length > 0 && (
                        <fieldset>
                            <legend className="text-muted-foreground mb-2 text-sm">Size (in stock)</legend>
                            <div className="flex flex-wrap gap-2">
                                {facets.sizes.map((size) => (
                                    <FilterPill
                                        key={size}
                                        active={filters.size === size}
                                        onClick={() => apply({ size: filters.size === size ? null : size })}
                                        className="min-w-11"
                                    >
                                        {size}
                                    </FilterPill>
                                ))}
                            </div>
                        </fieldset>
                    )}

                    {facets.priceRange && <PriceRange filters={filters} range={facets.priceRange} apply={apply} />}
                </div>
            )}
        </div>
    );
}

/** Minimum and maximum price in pounds, applied together. */
function PriceRange({
    filters,
    range,
    apply,
}: {
    filters: CatalogueFilters;
    range: { min: number; max: number };
    apply: (changes: Partial<CatalogueFilters>) => void;
}) {
    const [min, setMin] = useState(filters.min?.toString() ?? '');
    const [max, setMax] = useState(filters.max?.toString() ?? '');
    const id = useId();
    const toPounds = (value: string) => (value.trim() === '' ? null : Math.max(0, Math.floor(Number(value)) || 0));

    const submit = (event: FormEvent) => {
        event.preventDefault();
        let low = toPounds(min);
        let high = toPounds(max);
        if (low !== null && high !== null && low > high) [low, high] = [high, low];
        apply({ min: low, max: high });
    };

    const inputClass =
        'border-input bg-background focus-visible:ring-ring h-10 w-24 rounded-md border pr-2 pl-6 text-sm focus-visible:ring-2 focus-visible:outline-none';

    return (
        <form onSubmit={submit}>
            <fieldset>
                <legend className="text-muted-foreground mb-2 text-sm">Price</legend>
                <div className="flex items-end gap-2">
                    {[
                        { key: 'min', label: 'Minimum price', value: min, set: setMin, placeholder: range.min },
                        { key: 'max', label: 'Maximum price', value: max, set: setMax, placeholder: range.max },
                    ].map((field, index) => (
                        <div key={field.key} className="flex items-center gap-2">
                            {index === 1 && (
                                <span aria-hidden className="text-muted-foreground">
                                    to
                                </span>
                            )}
                            <label htmlFor={`${id}-${field.key}`} className="sr-only">
                                {field.label} in pounds
                            </label>
                            <div className="relative">
                                <span
                                    aria-hidden
                                    className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm"
                                >
                                    £
                                </span>
                                <input
                                    id={`${id}-${field.key}`}
                                    type="number"
                                    inputMode="numeric"
                                    min={0}
                                    step={1}
                                    value={field.value}
                                    onChange={(event) => field.set(event.target.value)}
                                    placeholder={String(field.placeholder)}
                                    className={inputClass}
                                />
                            </div>
                        </div>
                    ))}
                    <button
                        type="submit"
                        className="border-input hover:bg-accent focus-visible:ring-ring h-10 rounded-md border px-3 text-sm font-medium focus-visible:ring-2 focus-visible:outline-none"
                    >
                        Apply
                    </button>
                </div>
            </fieldset>
        </form>
    );
}
