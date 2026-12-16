import { useState } from 'react';
import { GeoMap } from '@artisanpack-ui/react';

export default function CountriesExample() {
  const [country, setCountry] = useState<string | null>(null);
  return (
    <GeoMap
      title="Visitors by country"
      description="The table is the primary view; the map pictures the same numbers."
      data={[
        { code: 'US', value: 8240 },
        { code: 'DE', value: 2592 },
        { code: 'GB', value: 1893 },
        { code: 'CA', value: 1509 },
        { code: 'FR', value: 864 },
      ]}
      dimension="Country"
      selected={country ? [country] : []}
      onTileSelect={({ code }) => setCountry(code === country ? null : code)}
    />
  );
}
