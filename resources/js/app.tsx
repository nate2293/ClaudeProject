import '../css/app.css';

import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';
import { route as routeFn } from 'ziggy-js';
import { PageCurtains } from './components/ui/page-curtains';
import { initializeTheme } from './hooks/use-appearance';
import { initializeStyle } from './hooks/use-style-lab';
import { configureCurrency } from './lib/format';
import { type SharedData } from './types';

declare global {
    const route: typeof routeFn;
}

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

createInertiaApp({
    title: (title) => (title ? `${title} · ${appName}` : appName),
    resolve: (name) => resolvePageComponent(`./pages/${name}.tsx`, import.meta.glob('./pages/**/*.tsx')),
    setup({ el, App, props }) {
        configureCurrency((props.initialPage.props as unknown as SharedData).shop.currency);

        const root = createRoot(el);

        root.render(
            <>
                <App {...props} />
                {/* Outside the pages, so the transition survives the page change it covers. */}
                <PageCurtains>
                    <span className="font-logo text-3xl sm:text-4xl">Loom &amp; Lane</span>
                </PageCurtains>
            </>,
        );
    },
    progress: {
        color: '#4B5563',
    },
});

// This will set light / dark mode on load...
initializeTheme();
initializeStyle();
