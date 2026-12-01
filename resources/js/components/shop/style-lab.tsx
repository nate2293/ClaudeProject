import { type Depth, type Shape, useStyleLab } from '@/hooks/use-style-lab';
import { cn } from '@/lib/utils';
import { type SharedData } from '@/types';
import { usePage } from '@inertiajs/react';
import { FlaskConical, X } from 'lucide-react';
import { type ReactNode, useId, useState } from 'react';

interface Choice<T extends string> {
    value: T;
    label: string;
    hint: string;
}

const shapes: Choice<Shape>[] = [
    { value: 'soft', label: 'Soft', hint: '10–24px corners, pills' },
    { value: 'sharp', label: 'Sharp', hint: '2 / 4 / 6px, no pills' },
];

const depths: Choice<Depth>[] = [
    { value: 'soft', label: 'Soft', hint: 'gentle shadows' },
    { value: 'flat', label: 'Flat', hint: 'no shadows' },
    { value: 'layered', label: 'Layered', hint: 'stacked elevation' },
];

/** A row of radio buttons drawn as a segmented control. */
function Segmented<T extends string>({
    legend,
    name,
    choices,
    value,
    onChange,
}: {
    legend: string;
    name: string;
    choices: Choice<T>[];
    value: T;
    onChange: (value: T) => void;
}) {
    return (
        <fieldset>
            <legend className="text-muted-foreground mb-1.5 text-xs">{legend}</legend>
            <div className="bg-muted grid gap-1 rounded-md p-1" style={{ gridTemplateColumns: `repeat(${choices.length}, minmax(0, 1fr))` }}>
                {choices.map((choice) => (
                    <label key={choice.value} className="relative">
                        <input
                            type="radio"
                            name={name}
                            value={choice.value}
                            checked={value === choice.value}
                            onChange={() => onChange(choice.value)}
                            className="peer sr-only"
                        />
                        <span className="peer-checked:bg-background peer-checked:text-foreground text-muted-foreground peer-focus-visible:ring-ring block cursor-pointer rounded-sm px-2 py-1.5 text-center text-sm transition-colors peer-checked:shadow-sm peer-focus-visible:ring-2">
                            {choice.label}
                            <span className="block text-[10px] leading-tight opacity-80">{choice.hint}</span>
                        </span>
                    </label>
                ))}
            </div>
        </fieldset>
    );
}

function Panel({ children, onClose, titleId }: { children: ReactNode; onClose: () => void; titleId: string }) {
    return (
        <div
            role="dialog"
            aria-labelledby={titleId}
            onKeyDown={(event) => event.key === 'Escape' && onClose()}
            className="bg-popover text-popover-foreground rounded-tile shadow-float w-72 border p-4"
        >
            <div className="mb-3 flex items-center justify-between">
                <h2 id={titleId} className="text-sm font-medium">
                    Style lab
                </h2>
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close style lab"
                    className="text-muted-foreground hover:text-foreground focus-visible:ring-ring rounded-sm p-1 focus-visible:ring-2 focus-visible:outline-none"
                >
                    <X className="size-4" aria-hidden />
                </button>
            </div>
            {children}
        </div>
    );
}

/**
 * A local-only panel for trying the shop's shape and depth tokens: corners
 * (soft or sharp) and elevation (soft, flat or layered), applied site-wide and
 * remembered in this browser. Hidden outside local development.
 */
export function StyleLab() {
    const { styleLab } = usePage<SharedData>().props;
    const { style, update, reset } = useStyleLab();
    const [open, setOpen] = useState(false);
    const id = useId();

    if (!styleLab) return null;

    return (
        <div className="fixed bottom-[calc(env(safe-area-inset-bottom)+5.25rem)] left-4 z-50 flex flex-col items-start gap-2 lg:bottom-6 lg:left-6">
            {open && (
                <Panel onClose={() => setOpen(false)} titleId={`${id}-title`}>
                    <div className="space-y-3">
                        <Segmented
                            legend="Corners"
                            name={`${id}-shape`}
                            choices={shapes}
                            value={style.shape}
                            onChange={(shape) => update({ shape })}
                        />
                        <Segmented legend="Depth" name={`${id}-depth`} choices={depths} value={style.depth} onChange={(depth) => update({ depth })} />
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                        <p className="text-muted-foreground text-[11px]">Local only. Saved in this browser.</p>
                        <button
                            type="button"
                            onClick={reset}
                            className="text-primary rounded-sm text-xs underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:outline-none"
                        >
                            Reset
                        </button>
                    </div>
                </Panel>
            )}
            <button
                type="button"
                onClick={() => setOpen((value) => !value)}
                aria-expanded={open}
                className={cn(
                    'bg-background text-foreground focus-visible:ring-ring rounded-pill shadow-float flex items-center gap-2 border px-3 py-2 text-xs font-medium focus-visible:ring-[3px] focus-visible:outline-none',
                    open && 'bg-muted',
                )}
            >
                <FlaskConical aria-hidden className="text-primary size-4" />
                Style lab
                <span className="text-muted-foreground font-normal">
                    {style.shape} / {style.depth}
                </span>
            </button>
        </div>
    );
}
