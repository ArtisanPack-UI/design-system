import { useState } from 'react';
import { SegmentedControl } from '@artisanpack-ui/react';

const options = [
  { value: 'pinned', label: 'Pinned' },
  { value: 'daily', label: 'Daily' },
  { value: 'none', label: 'None' },
];

export default function SettingExample() {
  const [visibility, setVisibility] = useState('daily');

  return (
    <SegmentedControl
      name="visibility"
      label="Show on dashboard"
      hint="Pinned widgets stay at the top."
      options={options}
      value={visibility}
      onValueChange={(value) => setVisibility(String(value))}
    />
  );
}
