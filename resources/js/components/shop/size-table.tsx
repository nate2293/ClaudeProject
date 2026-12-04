import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { Award, ChevronDown, ChevronUp } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { type KeyboardEvent, useId, useMemo, useRef, useState } from 'react';

/** A measurement span, or a single figure (e.g. a shoe's foot length, taken as the most it fits). */
export type Measure = [number, number] | number;

export interface SizeRow {
    size: string;
    [column: string]: Measure | string;
}

export interface SizeChart {
    id: string;
    /** Tab name. */
    label: string;
    /** The table's columns after Size, in order. */
    columns: { key: string; label: string }[];
    /** The columns "Find my size" asks for; a size fits when it covers every figure given. */
    measures: { key: string; label: string; placeholder: string }[];
    rows: SizeRow[];
    /** Extra detail after the size in "Your size is …", e.g. the EU size. */
    detail?: (row: SizeRow) => string;
}

const show = (value: Measure | string) => (Array.isArray(value) ? `${value[0]}–${value[1]}` : String(value));
const upper = (value: Measure | string) => (Array.isArray(value) ? value[1] : typeof value === 'number' ? value : Infinity);
const toNumber = (value: string) => (value.trim() === '' ? null : Number(value));

/**
 * The size that fits: the first whose upper figure covers every measurement
 * given, sizing up when they disagree. Null when nothing is typed, 'over'
 * when a measurement is past the largest size.
 */
export function fit(chart: SizeChart, values: Record<string, string>): number | 'over' | null {
    const given = chart.measures.map(({ key }) => [key, toNumber(values[key] ?? '')] as const).filter(([, value]) => value !== null && value > 0);
    if (given.length === 0) return null;

    let index = 0;
    for (const [key, value] of given) {
        const at = chart.rows.findIndex((row) => (value as number) <= upper(row[key]));
        if (at === -1) return 'over';
        index = Math.max(index, at);
    }
    return index;
}

/**
 * One chart as a shuffling table: type your measurements and your size slides
 * to the top with an award, or flip the order from the Size heading. Rows
 * glide to their new places (Motion layout animation), and simply swap for
 * reduced-motion users.
 */
export function SizeTable({ chart }: { chart: SizeChart }) {
    const reduce = useReducedMotion();
    const [largestFirst, setLargestFirst] = useState(false);
    const [values, setValues] = useState<Record<string, string>>({});
    const id = useId();

    const match = fit(chart, values);
    const yours = typeof match === 'number' ? chart.rows[match] : null;

    const ordered = useMemo(() => {
        const sorted = largestFirst ? [...chart.rows].reverse() : [...chart.rows];
        return yours ? [yours, ...sorted.filter((row) => row !== yours)] : sorted;
    }, [chart.rows, largestFirst, yours]);

    return (
        <div className="space-y-4">
            <div className="bg-secondary/60 rounded-lg border p-4">
                <p className="text-foreground text-sm font-medium">Find my size</p>
                <div
                    className={cn(
                        'mt-3 grid gap-3',
                        chart.measures.length > 2 ? 'grid-cols-3 sm:max-w-md' : chart.measures.length === 2 ? 'grid-cols-2 sm:max-w-sm' : 'max-w-44',
                    )}
                >
                    {chart.measures.map((measure) => (
                        <div key={measure.key} className="space-y-1.5">
                            <Label htmlFor={`${id}-${measure.key}`}>{measure.label}</Label>
                            <Input
                                id={`${id}-${measure.key}`}
                                type="number"
                                inputMode="decimal"
                                min={0}
                                step="any"
                                placeholder={measure.placeholder}
                                value={values[measure.key] ?? ''}
                                onChange={(e) => setValues((was) => ({ ...was, [measure.key]: e.target.value }))}
                            />
                        </div>
                    ))}
                </div>
                <p className="mt-3 min-h-5 text-sm" role="status">
                    {yours && (
                        <>
                            Your size is <strong>{yours.size}</strong>
                            {chart.detail && ` (${chart.detail(yours)})`}.
                        </>
                    )}
                    {match === 'over' && (
                        <>
                            That’s larger than our {chart.rows[chart.rows.length - 1].size}. <Link href={route('pages.contact')}>Get in touch</Link>{' '}
                            and we’ll help you find a fit.
                        </>
                    )}
                </p>
            </div>

            <div className="overflow-x-auto rounded-lg border">
                <table className="w-full text-left text-sm">
                    <thead className="bg-muted/60 text-foreground">
                        <tr>
                            <th className="px-4 py-3 font-semibold" aria-sort={largestFirst ? 'descending' : 'ascending'}>
                                <button
                                    type="button"
                                    onClick={() => setLargestFirst((flip) => !flip)}
                                    className="hover:text-primary focus-visible:ring-ring -mx-1 inline-flex items-center gap-1 rounded px-1 font-semibold focus-visible:ring-[3px] focus-visible:outline-none"
                                >
                                    Size
                                    {largestFirst ? <ChevronUp aria-hidden className="size-4" /> : <ChevronDown aria-hidden className="size-4" />}
                                    <span className="sr-only">, {largestFirst ? 'largest' : 'smallest'} first. Switch order</span>
                                </button>
                            </th>
                            {chart.columns.map((column) => (
                                <th key={column.key} className="px-4 py-3 font-semibold">
                                    {column.label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {ordered.map((row) => {
                            const isYours = row === yours;
                            return (
                                <motion.tr
                                    key={row.size}
                                    layout={reduce ? false : 'position'}
                                    transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                                    className={cn(
                                        'border-t first:border-t-0',
                                        // Stripes travel with their rows, so the shuffle is easy to follow.
                                        chart.rows.indexOf(row) % 2 ? 'bg-muted/30' : 'bg-background',
                                        isYours && 'bg-primary/10',
                                    )}
                                >
                                    <td className="text-foreground px-4 py-3 font-medium whitespace-nowrap">
                                        <span className={cn('inline-flex items-center gap-2', isYours && 'text-primary')}>
                                            {row.size}
                                            {isYours && (
                                                <>
                                                    <Award aria-hidden className="size-4" />
                                                    <span className="rounded-pill bg-primary text-primary-foreground px-2 py-0.5 text-xs">
                                                        Your size
                                                    </span>
                                                </>
                                            )}
                                        </span>
                                    </td>
                                    {chart.columns.map((column) => (
                                        <td key={column.key} className="px-4 py-3 whitespace-nowrap">
                                            {show(row[column.key])}
                                        </td>
                                    ))}
                                </motion.tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

/** The charts as tabs (Clothing, Kids, Shoes…). Arrow keys, Home and End move between tabs. */
export function SizeCharts({ charts }: { charts: SizeChart[] }) {
    const [active, setActive] = useState(charts[0].id);
    const tabs = useRef<(HTMLButtonElement | null)[]>([]);
    const id = useId();

    const onKeyDown = (event: KeyboardEvent, index: number) => {
        const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: charts.length - 1 }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        const to = (next + charts.length) % charts.length;
        setActive(charts[to].id);
        tabs.current[to]?.focus();
    };

    return (
        <div className="space-y-4">
            <div role="tablist" aria-label="Size charts" className="bg-secondary/60 inline-flex flex-wrap gap-1 rounded-lg border p-1">
                {charts.map((chart, index) => {
                    const selected = chart.id === active;
                    return (
                        <button
                            key={chart.id}
                            ref={(el) => {
                                tabs.current[index] = el;
                            }}
                            type="button"
                            role="tab"
                            id={`${id}-tab-${chart.id}`}
                            aria-selected={selected}
                            aria-controls={`${id}-panel-${chart.id}`}
                            tabIndex={selected ? 0 : -1}
                            onClick={() => setActive(chart.id)}
                            onKeyDown={(event) => onKeyDown(event, index)}
                            className={cn(
                                'focus-visible:ring-ring rounded-md px-3 py-1.5 text-sm transition-colors focus-visible:ring-2 focus-visible:outline-none',
                                selected ? 'bg-background text-foreground font-medium shadow-sm' : 'text-muted-foreground hover:text-foreground',
                            )}
                        >
                            {chart.label}
                        </button>
                    );
                })}
            </div>

            {charts.map(
                (chart) =>
                    chart.id === active && (
                        <div key={chart.id} role="tabpanel" id={`${id}-panel-${chart.id}`} aria-labelledby={`${id}-tab-${chart.id}`}>
                            <SizeTable chart={chart} />
                        </div>
                    ),
            )}
        </div>
    );
}
