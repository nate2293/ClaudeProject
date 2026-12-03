import { AccountSectionsBar, AccountSidebar, useAccountSection } from '@/components/account/account-sidebar';
import { Container } from '@/components/shop/container';
import { Breadcrumbs, type Crumb } from '@/components/shop/page-header';
import ShopLayout from '@/layouts/shop-layout';
import { type HTMLAttributes, type ReactNode } from 'react';

/**
 * The signed-in customer's account: the shop's header and footer, a sidebar of
 * account sections, and the current section on a light chambray ground.
 */
export default function AccountLayout({ title, crumbs = [], children }: { title?: string; crumbs?: Crumb[]; children: ReactNode }) {
    const section = useAccountSection();
    // Home › My account › the section, then anything deeper (e.g. an order). The section links back to itself only when there is something deeper.
    const trail: Crumb[] = [
        { label: 'Home', href: route('home') },
        { label: 'My account', href: route('account.orders') },
        ...(section ? [{ label: section.label, href: crumbs.length ? section.href : undefined }] : []),
        ...crumbs,
    ];

    return (
        <ShopLayout title={title}>
            <div className="bg-secondary/50 border-b">
                <Container className="py-8 sm:py-12">
                    <Breadcrumbs items={trail} />
                    <h1 className="font-display mb-4 text-2xl sm:mb-6 sm:text-3xl">My account</h1>
                    <AccountSectionsBar />
                    <div className="grid items-start gap-6 lg:grid-cols-[17rem_1fr] lg:gap-8">
                        <div className="hidden lg:block">
                            <AccountSidebar />
                        </div>
                        <div className="min-w-0">{children}</div>
                    </div>
                </Container>
            </div>
        </ShopLayout>
    );
}

/** A white panel inside the account area. */
export function AccountPanel({ children, className = '', ...props }: HTMLAttributes<HTMLElement> & { children: ReactNode; className?: string }) {
    return (
        <section {...props} className={`bg-background rounded-card overflow-hidden border ${className}`}>
            {children}
        </section>
    );
}
