import type { SizeChart } from '@/components/shop/size-table';
import charts from './size-charts.json';

/** The shop's size charts: used by the size guide and "Find my size" on product pages. */
// The figures live in size-charts.json, which the AI stylist reads too, so the two can never disagree.
const details: Record<string, SizeChart['detail']> = {
    clothing: (row) => `UK ${(row.uk as number[]).join('–')}`,
    kids: (row) => `ages ${row.size.replace('Y', '').replace('-', '–')}`,
    shoes: (row) => `EU ${row.eu}`,
    'kids-shoes': (row) => `EU ${row.eu}`,
};

export const sizeCharts: SizeChart[] = (charts as unknown as SizeChart[]).map((chart) => ({ ...chart, detail: details[chart.id] }));

/**
 * The chart a product's sizes come from (clothing, kids, shoes or kids'
 * shoes), or null for one-size pieces and sizes no chart covers.
 */
export function chartForSizes(sizes: string[]): SizeChart | null {
    let best: SizeChart | null = null;
    let bestMatches = 0;
    for (const chart of sizeCharts) {
        const names = new Set(chart.rows.map((row) => row.size));
        const matches = sizes.filter((size) => names.has(size)).length;
        if (matches > bestMatches) {
            best = chart;
            bestMatches = matches;
        }
    }
    return best && bestMatches >= Math.ceil(sizes.length / 2) ? best : null;
}
