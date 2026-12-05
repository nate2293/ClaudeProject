import { AnnouncementBar } from '@/components/shop/announcement-bar';
import { CheckoutOverlay } from '@/components/shop/checkout-overlay';
import { FlashMessage } from '@/components/shop/flash-message';
import { SavedNotification } from '@/components/shop/saved-notification';
import { ShopBottomMenu } from '@/components/shop/shop-bottom-menu';
import { SiteFooter } from '@/components/shop/site-footer';
import { SiteHeader } from '@/components/shop/site-header';
import { StylistWidget } from '@/components/shop/stylist-widget';
import { ThemeToggle } from '@/components/shop/theme-toggle';
import { Head } from '@inertiajs/react';
import { type ReactNode } from 'react';

interface ShopLayoutProps {
    title?: string;
    children: ReactNode;
    /** Show the site footer (default). The landing page leaves it out. */
    footer?: boolean;
}

/**
 * Shared shell for every public storefront page: sticky header, main content area and footer.
 */
export default function ShopLayout({ title, children, footer = true }: ShopLayoutProps) {
    return (
        <>
            {title && <Head title={title} />}

            <div className="flex min-h-screen flex-col">
                <a
                    href="#main"
                    className="bg-foreground text-background sr-only z-50 rounded-md px-4 py-2 focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
                >
                    Skip to content
                </a>

                <AnnouncementBar />
                <SiteHeader />
                <FlashMessage />

                {/* With a footer, the page is the curtain that lifts to reveal it (see "Footer sticky reveal" in app.css). */}
                <main id="main" className={footer ? 'reveal-page flex-1' : 'flex-1'}>
                    {children}
                </main>

                {footer && <SiteFooter className="reveal-footer" />}
                {/* Room for the floating bottom menu, so it never covers the footer. */}
                <div aria-hidden className="h-[calc(env(safe-area-inset-bottom)+5.5rem)] lg:hidden" />
            </div>

            <ShopBottomMenu />
            <CheckoutOverlay />
            <SavedNotification />
            <StylistWidget />
            {/* Phones and tablets: the light/dark switch floats just above the stylist button. */}
            <ThemeToggle
                floating
                className="fixed right-[1.375rem] bottom-[calc(env(safe-area-inset-bottom)+9.5rem)] z-40 lg:hidden [:root[data-sticky-cart]_&]:hidden"
            />
        </>
    );
}
