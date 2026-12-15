import { useState } from 'react';
import { ConditionBuilder } from '@artisanpack-ui/react';
import type { Condition, ConditionProperty } from '@artisanpack-ui/behavior';

const properties: ConditionProperty[] = [
  {
    key: 'plan',
    label: 'Plan',
    type: 'enum',
    values: [
      { value: 'pro', label: 'Pro' },
      { value: 'team', label: 'Team' },
    ],
  },
  { key: 'seats', label: 'Seats', type: 'number' },
  { key: 'referrer', label: 'Referrer', type: 'url' },
  { key: 'card_number', label: 'Card number', filterable: false },
];

export default function EventGoalExample() {
  const [conditions, setConditions] = useState<Condition[]>([
    { id: 'c1', property: 'plan', operator: 'is', value: 'pro' },
  ]);
  return (
    <ConditionBuilder
      value={conditions}
      onValueChange={setConditions}
      properties={properties}
      max={5}
      label="Conditions (optional)"
      hint="Only properties the event registry marks as filterable."
    />
  );
}
