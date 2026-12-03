import { cn } from '@/lib/utils';
import { ArrowLeft, ArrowRight, CalendarDays, X } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { useId, useState } from 'react';

/**
 * A desk-calendar date that flips over (top half falls away, bottom half
 * swings up) whenever the date changes, with a month picker beside it.
 * Adapted from a Motion flip calendar: same flip, the shop's colours, a
 * Monday-first month grid written here (dayzed doesn't support React 19),
 * and Intl dates instead of date-fns.
 */
interface FlipCalendarProps {
    value: Date;
    onChange: (date: Date) => void;
    /** Days that can be picked; others are shown but disabled. All by default. */
    isSelectable?: (date: Date) => boolean;
    /** Days to mark with a dot, e.g. launch days. */
    isMarked?: (date: Date) => boolean;
    /** What a marked day is, read out after its date, e.g. "launch day" or "LL-AB12 delivered". */
    describe?: (date: Date) => string | undefined;
    /** Accessible name for the picker, e.g. "Launch dates". */
    label?: string;
    /** Start with the picker open. */
    defaultOpen?: boolean;
    /** Months the picker can move between (any day in the month). Default: this month onwards. */
    earliest?: Date;
    latest?: Date;
    /** 'popover' drops the picker below the date; 'beside' lays it out next to it, e.g. inside a panel. */
    placement?: 'popover' | 'beside';
    /** Name for the open/close button, e.g. "launch calendar". */
    name?: string;
    className?: string;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** 1st, 2nd, 3rd, 4th … 11th, 12th, 13th … 21st. */
function ordinal(day: number) {
    const tens = day % 100;
    const suffix = tens >= 11 && tens <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[day % 10] ?? 'th';
    return `${day}${suffix}`;
}

/** The month as weeks of seven, Monday first, with nulls before the 1st and after the last day. */
function monthGrid(year: number, month: number): (Date | null)[][] {
    const first = new Date(year, month, 1);
    const blanks = (first.getDay() + 6) % 7;
    const days = new Date(year, month + 1, 0).getDate();
    const cells: (Date | null)[] = [...Array(blanks).fill(null), ...Array.from({ length: days }, (_, i) => new Date(year, month, i + 1))];
    while (cells.length % 7) cells.push(null);
    return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
}

export function FlipCalendar({
    value,
    onChange,
    isSelectable = () => true,
    isMarked,
    describe,
    label = 'Choose a date',
    defaultOpen = false,
    earliest = new Date(),
    latest,
    placement = 'popover',
    name = 'calendar',
    className,
}: FlipCalendarProps) {
    const [index, setIndex] = useState(0);
    const [shown, setShown] = useState(value);
    const [visible, setVisible] = useState(defaultOpen);
    const pickerId = useId();

    // Flip whenever the date changes, whoever changed it.
    if (!sameDay(shown, value)) {
        setShown(value);
        setIndex((i) => i + 1);
    }

    return (
        <MotionConfig reducedMotion="user">
            <div className={cn('relative flex', placement === 'beside' ? 'flex-wrap items-start gap-3' : 'flex-col items-end', className)}>
                <CalendarDisplay index={index} date={value} visible={visible} setVisible={setVisible} pickerId={pickerId} name={name} />
                <AnimatePresence>
                    {visible && (
                        <DatePicker
                            id={pickerId}
                            label={label}
                            selected={value}
                            isSelectable={isSelectable}
                            isMarked={isMarked}
                            describe={describe}
                            earliest={earliest}
                            latest={latest}
                            placement={placement}
                            onSelect={(date) => onChange(date)}
                        />
                    )}
                </AnimatePresence>
            </div>
        </MotionConfig>
    );
}

function CalendarDisplay({
    index,
    date,
    visible,
    setVisible,
    pickerId,
    name,
}: {
    name: string;
    index: number;
    date: Date;
    visible: boolean;
    setVisible: (fn: (was: boolean) => boolean) => void;
    pickerId: string;
}) {
    const month = date.toLocaleDateString('en-GB', { month: 'long' });
    const day = ordinal(date.getDate());

    return (
        <div className="border-primary bg-primary w-fit overflow-hidden rounded-xl border-2">
            <div className="flex items-center justify-between gap-2 px-1.5 py-0.5">
                <span className="text-primary-foreground text-xs font-medium tracking-wide uppercase">{month}</span>
                <button
                    type="button"
                    onClick={() => setVisible((was) => !was)}
                    aria-expanded={visible}
                    aria-controls={pickerId}
                    aria-label={visible ? `Close the ${name}` : `Open the ${name}`}
                    className="text-primary-foreground hover:text-primary-foreground/75 focus-visible:ring-primary-foreground rounded-sm transition-colors focus-visible:ring-2 focus-visible:outline-none"
                >
                    {visible ? <X aria-hidden className="size-3.5" /> : <CalendarDays aria-hidden className="size-3.5" />}
                </button>
            </div>
            {/* The date, read once for screen readers; the flipping halves are decoration. */}
            <span className="sr-only">{date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
            <div aria-hidden className="relative z-0 h-20 w-32 shrink-0 [perspective:400px]">
                <AnimatePresence mode="sync" initial={false}>
                    <motion.div
                        style={{ clipPath: 'polygon(0 0, 100% 0, 100% 50%, 0 50%)', zIndex: -index, backfaceVisibility: 'hidden' }}
                        key={index}
                        transition={{ duration: 0.75, ease: 'easeInOut' }}
                        initial={{ rotateX: '0deg' }}
                        animate={{ rotateX: '0deg' }}
                        exit={{ rotateX: '-180deg' }}
                        className="absolute inset-0"
                    >
                        <div className="bg-background text-foreground font-display grid h-full w-full place-content-center rounded-lg text-4xl">{day}</div>
                    </motion.div>
                    <motion.div
                        style={{ clipPath: 'polygon(0 50%, 100% 50%, 100% 100%, 0 100%)', zIndex: index, backfaceVisibility: 'hidden' }}
                        key={(index + 1) * 2}
                        initial={{ rotateX: '180deg' }}
                        animate={{ rotateX: '0deg' }}
                        exit={{ rotateX: '0deg' }}
                        transition={{ duration: 0.75, ease: 'easeInOut' }}
                        className="absolute inset-0"
                    >
                        <div className="bg-background text-foreground font-display relative grid h-full w-full place-content-center rounded-lg text-4xl">
                            {day}
                            <span className="text-muted-foreground absolute bottom-1 left-1/2 -translate-x-1/2 font-sans text-[10px]">{date.getFullYear()}</span>
                        </div>
                    </motion.div>
                </AnimatePresence>
            </div>
        </div>
    );
}

function DatePicker({
    id,
    label,
    selected,
    isSelectable,
    isMarked,
    describe,
    earliest,
    latest,
    placement,
    onSelect,
}: {
    earliest: Date;
    latest?: Date;
    placement: 'popover' | 'beside';
    id: string;
    label: string;
    selected: Date;
    isSelectable: (date: Date) => boolean;
    isMarked?: (date: Date) => boolean;
    describe?: (date: Date) => string | undefined;
    onSelect: (date: Date) => void;
}) {
    const [view, setView] = useState({ year: selected.getFullYear(), month: selected.getMonth() });
    const weeks = monthGrid(view.year, view.month);
    const title = new Date(view.year, view.month, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    const move = (step: number) => setView(({ year, month }) => ({ year: year + Math.floor((month + step) / 12), month: (month + step + 12) % 12 }));
    const monthIndex = (date: Date) => date.getFullYear() * 12 + date.getMonth();
    const atEarliest = view.year * 12 + view.month <= monthIndex(earliest);
    const atLatest = latest ? view.year * 12 + view.month >= monthIndex(latest) : false;

    return (
        <motion.div
            id={id}
            role="group"
            aria-label={label}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className={cn(
                'border-primary bg-background text-foreground w-fit rounded-lg border p-3',
                placement === 'popover' && 'absolute top-full right-0 z-30 mt-2 shadow-lg',
            )}
        >
            <div className="mb-2 flex items-center justify-between">
                <button
                    type="button"
                    onClick={() => move(-1)}
                    disabled={atEarliest}
                    aria-label="Previous month"
                    className="hover:text-primary rounded-sm p-0.5 disabled:opacity-30"
                >
                    <ArrowLeft aria-hidden className="size-4" />
                </button>
                <span className="text-sm font-medium" aria-live="polite">
                    {title}
                </span>
                <button
                    type="button"
                    onClick={() => move(1)}
                    disabled={atLatest}
                    aria-label="Next month"
                    className="hover:text-primary rounded-sm p-0.5 disabled:opacity-30"
                >
                    <ArrowRight aria-hidden className="size-4" />
                </button>
            </div>
            <div key={`${view.year}-${view.month}`} className="w-56">
                <div className="mb-1 grid grid-cols-7">
                    {WEEKDAYS.map((weekday) => (
                        <span key={weekday} className="text-muted-foreground text-center text-[11px]">
                            {weekday}
                        </span>
                    ))}
                </div>
                {weeks.map((week, w) => (
                    <div key={w} className="grid grid-cols-7 gap-0.5">
                        {week.map((date, d) => {
                            if (!date) return <span key={d} />;
                            const isSelected = sameDay(date, selected);
                            const selectable = isSelectable(date);
                            const marked = isMarked?.(date);
                            return (
                                <button
                                    key={d}
                                    type="button"
                                    disabled={!selectable}
                                    aria-pressed={isSelected}
                                    aria-label={[date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }), marked && describe?.(date)].filter(Boolean).join(', ')}
                                    onClick={() => onSelect(date)}
                                    className={cn(
                                        'focus-visible:ring-ring relative h-8 rounded text-sm tabular-nums transition-colors focus-visible:ring-2 focus-visible:outline-none',
                                        isSelected
                                            ? 'bg-primary text-primary-foreground'
                                            : selectable
                                              ? 'hover:bg-secondary font-medium'
                                              : 'text-muted-foreground/50 cursor-default',
                                    )}
                                >
                                    {date.getDate()}
                                    {marked && !isSelected && <span aria-hidden className="bg-primary absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full" />}
                                </button>
                            );
                        })}
                    </div>
                ))}
            </div>
        </motion.div>
    );
}
