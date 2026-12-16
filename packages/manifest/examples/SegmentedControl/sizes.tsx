import { useState } from 'react';
import { SegmentedControl } from '@artisanpack-ui/react';

const densities = [
  { value: 'compact', label: 'Compact', icon: 'list' },
  { value: 'default', label: 'Default', icon: 'layout-grid' },
  { value: 'comfortable', label: 'Comfortable', icon: 'square' },
];

export default function SizesExample() {
  const [density, setDensity] = useState('default');
  const change = (value: string | number) => setDensity(String(value));

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <SegmentedControl
        size="sm"
        label="Density"
        options={densities}
        value={density}
        onValueChange={change}
      />
      <SegmentedControl
        label="Density"
        options={densities}
        value={density}
        onValueChange={change}
      />
      <SegmentedControl
        size="lg"
        label="Density"
        options={densities}
        value={density}
        onValueChange={change}
      />
      <SegmentedControl
        fullWidth
        label="Density"
        options={densities}
        value={density}
        onValueChange={change}
      />
    </div>
  );
}
