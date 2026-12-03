import { Button } from '@/components/ui/button';
import { type SharedData } from '@/types';
import { router } from '@inertiajs/react';
import { Check, Copy, Link2, Mail, Share2 } from 'lucide-react';
import { useId, useState } from 'react';

/**
 * "Share your list": makes a link to a copy of the saved items, then offers
 * copy, the device's share sheet (where there is one) and email. The link is
 * made first and the sharing buttons pressed after, so the share sheet always
 * opens straight from a tap, as browsers require.
 */
export function ShareSavedList({ fromName }: { fromName?: string | null }) {
    const [url, setUrl] = useState<string | null>(null);
    const [making, setMaking] = useState(false);
    const [copied, setCopied] = useState(false);
    const inputId = useId();
    const canShare = typeof navigator !== 'undefined' && 'share' in navigator;
    const title = fromName ? `${fromName}’s saved pieces` : 'My saved pieces';

    const make = () => {
        setMaking(true);
        router.post(
            route('saved.share'),
            {},
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: (page) => setUrl((page.props as unknown as SharedData).flash.shareUrl ?? null),
                onFinish: () => setMaking(false),
            },
        );
    };

    const copy = async () => {
        if (!url) return;
        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        } catch {
            document.getElementById(inputId)?.focus();
        }
    };

    const share = () => url && navigator.share({ title, text: 'A few things I like at Loom & Lane', url }).catch(() => undefined);

    if (!url) {
        return (
            <Button variant="outline" onClick={make} disabled={making}>
                <Share2 aria-hidden />
                {making ? 'Making a link…' : 'Share your list'}
            </Button>
        );
    }

    return (
        <div className="bg-secondary/50 w-full max-w-xl rounded-lg border p-4">
            <label htmlFor={inputId} className="flex items-center gap-2 text-sm font-medium">
                <Link2 aria-hidden className="size-4" />
                Anyone with this link can see your saved pieces
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
                <input
                    id={inputId}
                    readOnly
                    value={url}
                    onFocus={(event) => event.target.select()}
                    className="border-input bg-background min-w-0 flex-1 rounded-md border px-3 py-2 text-sm"
                />
                <Button type="button" onClick={copy}>
                    {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
                    {copied ? 'Copied' : 'Copy link'}
                </Button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
                {canShare && (
                    <Button type="button" variant="outline" size="sm" onClick={share}>
                        <Share2 aria-hidden />
                        Share…
                    </Button>
                )}
                <Button asChild variant="outline" size="sm">
                    <a href={`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`A few things I like at Loom & Lane: ${url}`)}`}>
                        <Mail aria-hidden />
                        Email it
                    </a>
                </Button>
            </div>
            <p className="text-muted-foreground mt-3 text-xs" role="status">
                {copied ? 'Link copied.' : 'It shows your list as it is now; share again after changing it. Links last six months.'}
            </p>
        </div>
    );
}
