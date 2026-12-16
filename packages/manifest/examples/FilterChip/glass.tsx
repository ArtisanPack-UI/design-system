import { useState } from 'react';
import { Card, CheckboxGroup, FilterChip } from '@artisanpack-ui/react';

const labelOptions = [
  { value: 'Bug', label: 'Bug' },
  { value: 'Docs', label: 'Docs' },
];

export default function GlassExample() {
  const [labels, setLabels] = useState<(string | number)[]>(['Bug']);

  return (
    <div data-density="comfortable">
      <Card surface="glass">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <FilterChip label="Label" value={labels.map(String)} onClear={() => setLabels([])}>
            <CheckboxGroup
              label="Label"
              options={labelOptions}
              value={labels}
              onValueChange={setLabels}
            />
          </FilterChip>
          <FilterChip label="Milestone" />
        </div>
      </Card>
    </div>
  );
}
