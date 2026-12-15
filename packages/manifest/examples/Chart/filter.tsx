import { useState } from 'react';

import { Chart } from '@artisanpack-ui/react';

// Each slice filters the page: the app keeps the filter and passes it back as selected.
// The value comes from the page's data: check it against the allowed options before filtering.
export default function FilterExample() {
  const [device, setDevice] = useState<string[]>([]);
  return (
    <Chart
      type="donut"
      title="Devices"
      labels={['Desktop', 'Mobile', 'Tablet']}
      series={[13257, 10006, 1352]}
      dimension="Device"
      selected={device}
      patterns
      onMarkSelect={({ value }) => setDevice((current) => (current.includes(value) ? [] : [value]))}
    />
  );
}
