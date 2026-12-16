import { useState } from 'react';
import { Button, ConditionBuilder } from '@artisanpack-ui/react';
import {
  validateConditions,
  type Condition,
  type ConditionErrors,
  type ConditionProperty,
} from '@artisanpack-ui/behavior';

const properties: ConditionProperty[] = [
  { key: 'seats', label: 'Seats', type: 'number' },
  { key: 'coupon', label: 'Coupon' },
];

export default function ErrorsExample() {
  const [conditions, setConditions] = useState<Condition[]>([
    { id: 'c1', property: 'seats', operator: 'gt', value: 'ten' },
    { id: 'c2', property: 'coupon', operator: 'is', value: '' },
  ]);
  const [errors, setErrors] = useState<ConditionErrors>({});
  return (
    <>
      <ConditionBuilder
        value={conditions}
        onValueChange={setConditions}
        properties={properties}
        errors={errors}
      />
      <Button onClick={() => setErrors(validateConditions(conditions, properties))}>
        Save goal
      </Button>
    </>
  );
}
