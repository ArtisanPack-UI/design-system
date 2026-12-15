import { useState } from 'react';
import { DatePicker, type DatePickerValue } from '@artisanpack-ui/react';

export default function ComparisonExample() {
  const [range, setRange] = useState<DatePickerValue>(['2026-11-17', '2026-12-14']);
  const [comparison, setComparison] = useState<string[]>(['2026-10-20', '2026-11-16']);

  return (
    <DatePicker
      mode="range"
      label="Date range"
      hint="Pick the first day of the comparison. It is as long as the date range."
      value={range}
      onValueChange={setRange}
      comparison={comparison}
      onComparisonChange={setComparison}
      selecting="comparison"
      matchLength
    />
  );
}
