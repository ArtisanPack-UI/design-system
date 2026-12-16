import { useState } from 'react';
import { GeoMap } from '@artisanpack-ui/react';

export default function RegionsExample() {
  const [region, setRegion] = useState<string | null>(null);
  return (
    <>
      <GeoMap
        title="Visitors by state"
        data={[
          { code: 'US-CA', value: 2140 },
          { code: 'US-TX', value: 1320 },
          { code: 'US-NY', value: 1190 },
          { code: 'US-IL', value: 610 },
          { code: 'US-WA', value: 540 },
        ]}
        dimension="Region"
        selected={region ? [region] : []}
        onTileSelect={({ code }) => setRegion(code === region ? null : code)}
      />
      <GeoMap
        title="Visitors by German state"
        layout="rank"
        data={[
          { code: 'DE-BE', value: 812, label: 'Berlin' },
          { code: 'DE-BY', value: 640, label: 'Bayern' },
          { code: 'DE-HH', value: 310, label: 'Hamburg' },
        ]}
      />
    </>
  );
}
