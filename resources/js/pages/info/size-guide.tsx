import { InfoPage } from '@/components/shop/info-page';
import { type SizeChart, SizeCharts } from '@/components/shop/size-table';

const chest = { key: 'chest', label: 'Chest (cm)', placeholder: 'e.g. 92' };
const waist = { key: 'waist', label: 'Waist (cm)', placeholder: 'e.g. 76' };
const foot = { key: 'foot', label: 'Foot length (cm)', placeholder: 'e.g. 25' };

const charts: SizeChart[] = [
    {
        id: 'clothing',
        label: 'Clothing',
        columns: [
            { key: 'uk', label: 'UK' },
            { key: 'chest', label: 'Chest (cm)' },
            { key: 'waist', label: 'Waist (cm)' },
        ],
        measures: [chest, waist],
        detail: (row) => `UK ${(row.uk as number[]).join('–')}`,
        rows: [
            { size: 'XS', uk: [6, 8], chest: [81, 86], waist: [63, 68] },
            { size: 'S', uk: [8, 10], chest: [86, 91], waist: [68, 73] },
            { size: 'M', uk: [10, 12], chest: [91, 97], waist: [73, 79] },
            { size: 'L', uk: [12, 14], chest: [97, 104], waist: [79, 86] },
            { size: 'XL', uk: [14, 16], chest: [104, 112], waist: [86, 94] },
        ],
    },
    {
        id: 'kids',
        label: 'Kids',
        columns: [
            { key: 'height', label: 'Height (cm)' },
            { key: 'chest', label: 'Chest (cm)' },
            { key: 'waist', label: 'Waist (cm)' },
        ],
        measures: [
            { key: 'height', label: 'Height (cm)', placeholder: 'e.g. 120' },
            { ...chest, placeholder: 'e.g. 62' },
            { ...waist, placeholder: 'e.g. 56' },
        ],
        detail: (row) => `ages ${row.size.replace('Y', '').replace('-', '–')}`,
        rows: [
            { size: '2-3Y', height: [92, 98], chest: [52, 55], waist: [50, 52] },
            { size: '4-5Y', height: [104, 110], chest: [56, 58], waist: [53, 54] },
            { size: '6-7Y', height: [116, 122], chest: [60, 63], waist: [55, 57] },
            { size: '8-9Y', height: [128, 134], chest: [66, 69], waist: [58, 60] },
            { size: '10-11Y', height: [140, 146], chest: [72, 75], waist: [61, 63] },
        ],
    },
    {
        id: 'shoes',
        label: 'Shoes',
        columns: [
            { key: 'eu', label: 'EU' },
            { key: 'foot', label: 'Foot length (cm)' },
        ],
        measures: [foot],
        detail: (row) => `EU ${row.eu}`,
        rows: [
            { size: 'UK 3', eu: '36', foot: 22.5 },
            { size: 'UK 4', eu: '37', foot: 23.5 },
            { size: 'UK 5', eu: '38', foot: 24 },
            { size: 'UK 6', eu: '39', foot: 24.5 },
            { size: 'UK 7', eu: '40–41', foot: 25.5 },
            { size: 'UK 8', eu: '42', foot: 26.5 },
            { size: 'UK 9', eu: '43', foot: 27 },
            { size: 'UK 10', eu: '44', foot: 28 },
            { size: 'UK 11', eu: '45–46', foot: 29 },
            { size: 'UK 12', eu: '47', foot: 30 },
        ],
    },
    {
        id: 'kids-shoes',
        label: 'Kids’ shoes',
        columns: [
            { key: 'eu', label: 'EU' },
            { key: 'foot', label: 'Foot length (cm)' },
        ],
        measures: [{ ...foot, placeholder: 'e.g. 18' }],
        detail: (row) => `EU ${row.eu}`,
        rows: [
            { size: 'Kids 8', eu: '25', foot: 15.5 },
            { size: 'Kids 10', eu: '28', foot: 17 },
            { size: 'Kids 12', eu: '30–31', foot: 18.5 },
            { size: 'Kids 13', eu: '32', foot: 19.5 },
            { size: 'UK 1', eu: '33', foot: 20 },
            { size: 'UK 2', eu: '34–35', foot: 21 },
        ],
    },
];

export default function SizeGuide() {
    return (
        <InfoPage
            title="Size guide"
            description="Find your fit. All measurements are body measurements in centimetres."
            sections={[
                {
                    heading: 'Size charts',
                    body: <SizeCharts charts={charts} />,
                },
                {
                    heading: 'How to measure',
                    body: (
                        <ul className="list-disc space-y-2 pl-5">
                            <li>
                                <strong>Chest:</strong> measure around the fullest part, keeping the tape horizontal.
                            </li>
                            <li>
                                <strong>Waist:</strong> measure around your natural waistline.
                            </li>
                            <li>
                                <strong>Height (kids):</strong> stand them against a wall without shoes and measure from the floor to the top of their
                                head.
                            </li>
                            <li>
                                <strong>Foot length:</strong> stand on a sheet of paper, mark the heel and the longest toe, and measure between the
                                marks. Measure both feet in the evening and use the longer one.
                            </li>
                        </ul>
                    ),
                },
                {
                    heading: 'Between sizes?',
                    body: (
                        <p>
                            Our knitwear and outerwear are cut with a relaxed fit, so we recommend sizing down if you prefer a closer fit. For
                            children, and for shoes, size up: they grow, and feet swell through the day.
                        </p>
                    ),
                },
            ]}
        />
    );
}
