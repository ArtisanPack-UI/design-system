import { FunnelChart } from '@artisanpack-ui/react';

// Filter by a stable key, never the translated label: onGroupSelect's name is the display text.
const devices = ['desktop', 'mobile', 'tablet'];

export default function GroupsExample({ onFilter }: { onFilter: (device: string) => void }) {
  return (
    <FunnelChart
      title="Funnel by device"
      steps={[
        { label: 'Viewed pricing', value: 4820 },
        { label: 'Started signup', value: 1930 },
        { label: 'Verified email', value: 1210 },
        { label: 'Signup', value: 604 },
      ]}
      groups={[
        { name: 'Desktop', values: [2650, 1190, 790, 430] },
        { name: 'Mobile', values: [1960, 660, 370, 150] },
        { name: 'Tablet', values: [210, 80, 50, 24] },
      ]}
      onGroupSelect={({ index }) => onFilter(devices[index])}
    />
  );
}
