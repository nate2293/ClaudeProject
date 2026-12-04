import { InfoPage } from '@/components/shop/info-page';
import { SizeCharts } from '@/components/shop/size-table';
import { sizeCharts as charts } from '@/data/size-charts';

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
