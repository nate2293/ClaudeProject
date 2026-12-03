import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { Award, ChevronDown, ChevronUp } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useId, useMemo, useState } from 'react';

type Range = [number, number];

export interface SizeRow {
    size: string;
    uk: Range;
    chest: Range;
    waist: Range;
}

const range = ([low, high]: Range) => `${low}–${high}`;

/**
 * The size that fits: the first whose upper bound covers every measurement
 * given, sizing up when chest and waist disagree. Null when nothing is typed,
 * 'over' when a measurement is past the largest size.
 */
function fit(rows: SizeRow[], chest: number | null, waist: number | null): number | 'over' | null {
    const given = [
        [chest, 'chest'],
        [waist, 'waist'],
    ].filter((pair): pair is [number, 'chest' | 'waist'] => typeof pair[0] === 'number' && pair[0] > 0);
    if (given.length === 0) return null;

    let index = 0;
    for (const [value, key] of given) {
        const at = rows.findIndex((row) => value <= row[key][1]);
        if (at === -1) return 'over';
        index = Math.max(index, at);
    }
    return index;
}

const toNumber = (value: string) => (value.trim() === '' ? null : Number(value));

/**
 * The size chart as a shuffling table: type your chest and waist and your size
 * slides to the top with an award, or flip the order from the Size heading.
 * Rows glide to their new places (Motion layout animation), and simply swap
 * for reduced-motion users.
 */
export function SizeTable({ rows }: { rows: SizeRow[] }) {
    const reduce = useReducedMotion();
    const [largestFirst, setLargestFirst] = useState(false);
    const [chest, setChest] = useState('');
    const [waist, setWaist] = useState('');
    const chestId = useId();
    const waistId = useId();

    const match = fit(rows, toNumber(chest), toNumber(waist));
    const yours = typeof match === 'number' ? rows[match] : null;

    const ordered = useMemo(() => {
        const sorted = largestFirst ? [...rows].reverse() : [...rows];
        return yours ? [yours, ...sorted.filter((row) => row !== yours)] : sorted;
    }, [rows, largestFirst, yours]);

    return (
        <div className="space-y-4">
            <div className="bg-secondary/60 rounded-lg border p-4">
                <p className="text-foreground text-sm font-medium">Find my size</p>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:max-w-sm">
                    <div className="space-y-1.5">
                        <Label htmlFor={chestId}>Chest (cm)</Label>
                        <Input
                            id={chestId}
                            type="number"
                            inputMode="decimal"
                            min={0}
                            placeholder="e.g. 92"
                            value={chest}
                            onChange={(e) => setChest(e.target.value)}
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor={waistId}>Waist (cm)</Label>
                        <Input
                            id={waistId}
                            type="number"
                            inputMode="decimal"
                            min={0}
                            placeholder="e.g. 76"
                            value={waist}
                            onChange={(e) => setWaist(e.target.value)}
                        />
                    </div>
                </div>
                <p className="mt-3 min-h-5 text-sm" role="status">
                    {yours && (
                        <>
                            Your size is <strong>{yours.size}</strong> (UK {range(yours.uk)}).
                        </>
                    )}
                    {match === 'over' && (
                        <>
                            That’s larger than our {rows[rows.length - 1].size}. <Link href={route('pages.contact')}>Get in touch</Link> and we’ll
                            help you find a fit.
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
                            <th className="px-4 py-3 font-semibold">UK</th>
                            <th className="px-4 py-3 font-semibold">Chest (cm)</th>
                            <th className="px-4 py-3 font-semibold">Waist (cm)</th>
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
                                        rows.indexOf(row) % 2 ? 'bg-muted/30' : 'bg-background',
                                        isYours && 'bg-primary/10',
                                    )}
                                >
                                    <td className="text-foreground px-4 py-3 font-medium">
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
                                    <td className="px-4 py-3">{range(row.uk)}</td>
                                    <td className="px-4 py-3">{range(row.chest)}</td>
                                    <td className="px-4 py-3">{range(row.waist)}</td>
                                </motion.tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
