import { AccountPager, AccountSectionsBar, AccountSidebar } from '@/components/account/account-sidebar';
import { Container } from '@/components/shop/container';
import ShopLayout from '@/layouts/shop-layout';
import { type HTMLAttributes, type ReactNode } from 'react';

/**
 * The signed-in customer's account: the shop's header and footer, a sidebar of
 * account sections, and the current section on a light chambray ground.
 */
export default function AccountLayout({ title, children }: { title?: string; children: ReactNode }) {
    return (
        <ShopLayout title={title}>
            <div className="bg-secondary/50 border-b">
                <Container className="py-8 sm:py-12">
                    <div className="mb-4 flex items-center justify-between gap-4 sm:mb-6">
                        <h1 className="font-display text-2xl sm:text-3xl">My account</h1>
                        <AccountPager variant="compact" />
                    </div>
                    <AccountSectionsBar />
                    <div className="grid items-start gap-6 lg:grid-cols-[17rem_1fr] lg:gap-8">
                        <div className="hidden lg:block">
                            <AccountSidebar />
                        </div>
                        <div className="min-w-0">
                            {children}
                            <AccountPager className="mt-8" />
                        </div>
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
