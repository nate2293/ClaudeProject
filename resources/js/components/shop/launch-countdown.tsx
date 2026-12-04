import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { storeName } from '@/data/storefront';
import { cn } from '@/lib/utils';
import { CalendarPlus } from 'lucide-react';
import { useAnimate, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** The time now, updated every second while the component is on screen. */
function useNow() {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), SECOND);
        return () => clearInterval(timer);
    }, []);
    return now;
}

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * A number that shifts when it changes: the old value slides up and fades
 * out, then the new one slides up into place (from a Motion "shifting
 * countdown"). Still for reduced-motion users.
 */
function ShiftingNumber({ value }: { value: string }) {
    const [scope, animate] = useAnimate<HTMLSpanElement>();
    const [shown, setShown] = useState(value);
    const still = useReducedMotion();

    useEffect(() => {
        if (value === shown) return;
        if (still || !scope.current) {
            setShown(value);
            return;
        }
        let cancelled = false;
        (async () => {
            await animate(scope.current, { y: ['0%', '-50%'], opacity: [1, 0] }, { duration: 0.35 });
            if (cancelled) return;
            setShown(value);
            await animate(scope.current, { y: ['50%', '0%'], opacity: [0, 1] }, { duration: 0.35 });
        })();
        return () => {
            cancelled = true;
        };
    }, [value, shown, still, animate, scope]);

    return (
        <span className="block overflow-hidden">
            <span ref={scope} className="block font-mono text-base leading-none font-semibold tabular-nums">
                {shown}
            </span>
        </span>
    );
}

/**
 * Days, hours, minutes and seconds until a launch, ticking live. Screen
 * readers get the date once instead of a number changing every second.
 */
export function LaunchCountdown({ launchesAt, className }: { launchesAt: string; className?: string }) {
    const now = useNow();
    const left = new Date(launchesAt).getTime() - now;
    const when = new Date(launchesAt).toLocaleString('en-GB', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });

    if (left <= 0) {
        return <p className={cn('text-sm font-medium', className)}>On sale now. Refresh to shop it.</p>;
    }

    const parts = [
        { value: Math.floor(left / DAY), unit: 'days' },
        { value: Math.floor((left % DAY) / HOUR), unit: 'hrs' },
        { value: Math.floor((left % HOUR) / MINUTE), unit: 'mins' },
        { value: Math.floor((left % MINUTE) / SECOND), unit: 'secs' },
    ];

    return (
        <div className={className}>
            <p className="sr-only">Goes on sale {when}.</p>
            <div role="timer" aria-hidden className="flex gap-1.5">
                {parts.map(({ value, unit }) => (
                    <span key={unit} className="min-w-11 rounded-md bg-black/35 px-1.5 py-1 text-center backdrop-blur-sm">
                        <ShiftingNumber value={unit === 'days' ? String(value) : pad(value)} />
                        <span className="mt-0.5 block text-[10px] tracking-wide text-white/75 uppercase">{unit}</span>
                    </span>
                ))}
            </div>
        </div>
    );
}

/** 20261209T090000Z: the UTC form both Google Calendar and .ics files use. */
const utc = (date: Date) =>
    date
        .toISOString()
        .replace(/[-:]/g, '')
        .replace(/\.\d{3}/, '');

/** Commas, semicolons, backslashes and new lines must be escaped in .ics text. */
const icsText = (text: string) =>
    text
        .replace(/\\/g, '\\\\')
        .replace(/([,;])/g, '\\$1')
        .replace(/\n/g, '\\n');

interface LaunchEvent {
    id: number;
    name: string;
    launchesAt: string;
    href: string;
}

function eventDetails({ name, launchesAt, href }: LaunchEvent) {
    const start = new Date(launchesAt);
    const end = new Date(start.getTime() + 30 * MINUTE);
    return {
        title: `${name} goes on sale at ${storeName}`,
        description: `The ${name} goes on sale now. Shop it here: ${href}`,
        start,
        end,
    };
}

function googleLink(event: LaunchEvent) {
    const { title, description, start, end } = eventDetails(event);
    const params = new URLSearchParams({ action: 'TEMPLATE', text: title, dates: `${utc(start)}/${utc(end)}`, details: description });
    return `https://calendar.google.com/calendar/render?${params}`;
}

/** Saves a one-event .ics file, which Apple Calendar, Outlook and most others open. */
function downloadIcs(event: LaunchEvent) {
    const { title, description, start, end } = eventDetails(event);
    const ics = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        `PRODID:-//${storeName}//Launches//EN`,
        'CALSCALE:GREGORIAN',
        'BEGIN:VEVENT',
        `UID:launch-${event.id}-${utc(start)}@${location.host}`,
        `DTSTAMP:${utc(new Date())}`,
        `DTSTART:${utc(start)}`,
        `DTEND:${utc(end)}`,
        `SUMMARY:${icsText(title)}`,
        `DESCRIPTION:${icsText(description)}`,
        `URL:${event.href}`,
        'BEGIN:VALARM',
        'TRIGGER:-PT15M',
        'ACTION:DISPLAY',
        `DESCRIPTION:${icsText(title)}`,
        'END:VALARM',
        'END:VEVENT',
        'END:VCALENDAR',
    ].join('\r\n');

    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    const link = Object.assign(document.createElement('a'), {
        href: url,
        download: `${event.name.replace(/[^\w-]+/g, '-').toLowerCase()}-launch.ics`,
    });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** "Add to calendar": Google Calendar, or an .ics file for Apple Calendar and Outlook, with a reminder 15 minutes before. */
export function AddToCalendar({ event, className }: { event: LaunchEvent; className?: string }) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button
                    type="button"
                    aria-label={`Add the ${event.name} launch to your calendar`}
                    className={cn(
                        'rounded-pill grid size-9 shrink-0 place-items-center bg-white/95 text-neutral-900 transition hover:bg-white focus-visible:ring-[3px] focus-visible:ring-white/70 focus-visible:outline-none',
                        className,
                    )}
                >
                    <CalendarPlus aria-hidden className="size-4" />
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
                <DropdownMenuItem asChild>
                    <a href={googleLink(event)} target="_blank" rel="noopener noreferrer" className="cursor-pointer">
                        Google Calendar
                    </a>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => downloadIcs(event)} className="cursor-pointer">
                    Apple Calendar or Outlook (.ics)
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
