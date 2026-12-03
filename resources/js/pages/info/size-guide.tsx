import { InfoPage } from '@/components/shop/info-page';
import { type SizeRow, SizeTable } from '@/components/shop/size-table';

const sizes: SizeRow[] = [
    { size: 'XS', uk: [6, 8], chest: [81, 86], waist: [63, 68] },
    { size: 'S', uk: [8, 10], chest: [86, 91], waist: [68, 73] },
    { size: 'M', uk: [10, 12], chest: [91, 97], waist: [73, 79] },
    { size: 'L', uk: [12, 14], chest: [97, 104], waist: [79, 86] },
    { size: 'XL', uk: [14, 16], chest: [104, 112], waist: [86, 94] },
];

export default function SizeGuide() {
    return (
        <InfoPage
            title="Size guide"
            description="Find your fit. All measurements are body measurements in centimetres."
            sections={[
                {
                    heading: 'Clothing sizes',
                    body: <SizeTable rows={sizes} />,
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
                        </ul>
                    ),
                },
                {
                    heading: 'Between sizes?',
                    body: <p>Our knitwear and outerwear are cut with a relaxed fit, so we recommend sizing down if you prefer a closer fit.</p>,
                },
            ]}
        />
    );
}
