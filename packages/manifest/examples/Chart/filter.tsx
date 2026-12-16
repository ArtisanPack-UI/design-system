import { useState } from 'react';

import { Chart } from '@artisanpack-ui/react';

const devices = [
  { key: 'desktop', label: 'Desktop' },
  { key: 'mobile', label: 'Mobile' },
  { key: 'tablet', label: 'Tablet' },
];

// Each slice filters the page: the app keeps the filter and passes it back as selected.
// Filter by a stable key, never the translated label: onMarkSelect's value is the display text.
// The key comes from the browser: check it against the allowed options before filtering.
export default function FilterExample() {
  const [device, setDevice] = useState<string[]>([]);
  return (
    <Chart
      type="donut"
      title="Devices"
      labels={devices.map((option) => option.label)}
      series={[13257, 10006, 1352]}
      dimension="Device"
      selected={devices.flatMap((option, index) => (device.includes(option.key) ? [index] : []))}
      patterns
      onMarkSelect={({ index }) => {
        const key = devices[index].key;
        setDevice((current) => (current.includes(key) ? [] : [key]));
      }}
    />
  );
}
