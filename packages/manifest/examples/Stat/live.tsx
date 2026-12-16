import { formatNumber } from '@artisanpack-ui/behavior';
import { Stat } from '@artisanpack-ui/react';

export default function LiveExample({ visitorsNow }: { visitorsNow: number }) {
  return <Stat label="Visitors right now" value={formatNumber(visitorsNow)} live bare />;
}
