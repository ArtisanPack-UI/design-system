import { FunnelChart } from '@artisanpack-ui/react';

export default function BarsExample() {
  return (
    <FunnelChart
      layout="bars"
      title="Signup funnel"
      steps={[
        { label: 'Viewed pricing', value: 4820 },
        { label: 'Started signup', value: 1930 },
        { label: 'Verified email', value: 1210 },
        { label: 'First report', value: 604 },
      ]}
      tabular
    />
  );
}
