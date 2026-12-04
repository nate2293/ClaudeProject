import { fit, type SizeChart } from '@/components/shop/size-table';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { type SharedData } from '@/types';
import { Link, router, usePage } from '@inertiajs/react';
import { Ruler, Sparkles } from 'lucide-react';
import { useEffect, useId, useState } from 'react';

const STORAGE_KEY = 'measurements';

type Values = Record<string, string>;

function remembered(chartId: string, account?: Record<string, Record<string, number>> | null): Values {
    const fromAccount = account?.[chartId];
    if (fromAccount) return Object.fromEntries(Object.entries(fromAccount).map(([k, v]) => [k, String(v)]));
    try {
        return (JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, Values>)[chartId] ?? {};
    } catch {
        return {};
    }
}

/**
 * "Find my size" beside a product's size picker: the size guide's measurements
 * for this kind of piece (clothing, kids, shoes), the size they point to, and
 * a button that picks it. Measurements are remembered in the browser, and in
 * the account for signed-in shoppers, so the suggestion is there next time.
 */
export function FindMySize({
    chart,
    sizes,
    isAvailable,
    onChoose,
}: {
    chart: SizeChart;
    /** The sizes this piece comes in. */
    sizes: string[];
    isAvailable: (size: string) => boolean;
    onChoose: (size: string) => void;
}) {
    const { auth } = usePage<SharedData>().props;
    const [open, setOpen] = useState(false);
    const [values, setValues] = useState<Values>({});
    const id = useId();

    // Fill in what was remembered (after mount, as storage isn't there on the server).
    useEffect(() => setValues(remembered(chart.id, auth.user?.measurements)), [chart.id, auth.user?.measurements]);

    const match = fit(chart, values);
    const suggested = typeof match === 'number' ? chart.rows[match].size : null;
    const made = suggested !== null && sizes.includes(suggested);
    const inStock = made && isAvailable(suggested);
    const hasSaved = Object.values(values).some((v) => v.trim() !== '');

    const remember = () => {
        try {
            const all = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
            localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...all, [chart.id]: values }));
        } catch {
            // Not remembered in this browser.
        }
        if (auth.user) {
            const numbers = Object.fromEntries(chart.measures.map(({ key }) => [key, values[key]?.trim() ? Number(values[key]) : null]));
            router.patch(route('account.measurements.update'), { chart: chart.id, ...numbers }, { preserveScroll: true, preserveState: true });
        }
    };

    const choose = () => {
        if (!suggested || !inStock) return;
        remember();
        onChoose(suggested);
        setOpen(false);
    };

    return (
        <div>
            <button
                type="button"
                aria-expanded={open}
                aria-controls={id}
                onClick={() => setOpen((was) => !was)}
                className="text-foreground hover:text-primary inline-flex items-center gap-1.5 text-sm underline underline-offset-4"
            >
                <Ruler aria-hidden className="size-4" />
                {hasSaved && suggested ? `Your size: ${suggested}` : 'Find my size'}
            </button>

            {open && (
                <div id={id} className="bg-secondary/60 rounded-tile mt-3 border p-4">
                    <p className="text-sm font-medium">Find my size</p>
                    <p className="text-muted-foreground mt-0.5 text-xs">
                        Body measurements in centimetres.{' '}
                        <Link href={route('pages.size-guide')} className="underline underline-offset-4">
                            How to measure
                        </Link>
                    </p>
                    <div
                        className={`mt-3 grid gap-3 ${chart.measures.length > 2 ? 'grid-cols-3' : chart.measures.length === 2 ? 'grid-cols-2' : 'max-w-40'}`}
                    >
                        {chart.measures.map((measure) => (
                            <div key={measure.key} className="space-y-1.5">
                                <Label htmlFor={`${id}-${measure.key}`} className="text-xs">
                                    {measure.label}
                                </Label>
                                <Input
                                    id={`${id}-${measure.key}`}
                                    type="number"
                                    inputMode="decimal"
                                    min={0}
                                    step="any"
                                    placeholder={measure.placeholder}
                                    value={values[measure.key] ?? ''}
                                    onChange={(e) => setValues((was) => ({ ...was, [measure.key]: e.target.value }))}
                                    className="bg-background h-9"
                                />
                            </div>
                        ))}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm" role="status">
                        {match === null && <span className="text-muted-foreground">Enter a measurement to see your size.</span>}
                        {match === 'over' && (
                            <span>
                                That’s past our largest size. <Link href={route('pages.contact')}>Get in touch</Link> and we’ll help.
                            </span>
                        )}
                        {suggested && (
                            <>
                                <span className="flex items-center gap-1.5">
                                    <Sparkles aria-hidden className="text-primary size-4" />
                                    {made ? (
                                        <>
                                            Your size is <strong>{suggested}</strong>
                                            {!inStock && <> – sold out in this colour</>}
                                        </>
                                    ) : (
                                        <>
                                            Your size, <strong>{suggested}</strong>, isn’t made in this piece
                                        </>
                                    )}
                                </span>
                                {inStock && (
                                    <button
                                        type="button"
                                        onClick={choose}
                                        className="bg-primary text-primary-foreground rounded-pill focus-visible:ring-ring px-3.5 py-1.5 text-xs font-medium focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
                                    >
                                        Choose {suggested}
                                    </button>
                                )}
                            </>
                        )}
                    </div>
                    <p className="text-muted-foreground mt-2 text-xs">
                        {auth.user ? 'We’ll remember these in your account for next time.' : 'We’ll remember these on this device for next time.'}
                    </p>
                </div>
            )}
        </div>
    );
}
