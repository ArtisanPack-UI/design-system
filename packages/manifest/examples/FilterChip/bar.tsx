import { useState } from 'react';
import { CheckboxGroup, FilterChip, RadioGroup } from '@artisanpack-ui/react';

const labelOptions = [
  { value: 'Bug', label: 'Bug' },
  { value: 'Docs', label: 'Docs' },
  { value: 'Feature', label: 'Feature' },
];

const milestoneOptions = [
  { value: 'v1.1', label: 'v1.1' },
  { value: 'v2.0', label: 'v2.0' },
];

export default function BarExample() {
  const [labels, setLabels] = useState<(string | number)[]>(['Bug', 'Docs']);
  const [milestone, setMilestone] = useState<string | number | null>(null);

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      <FilterChip label="Label" icon="tag" value={labels.map(String)} onClear={() => setLabels([])}>
        <CheckboxGroup
          label="Label"
          options={labelOptions}
          value={labels}
          onValueChange={setLabels}
        />
      </FilterChip>

      <FilterChip
        label="Milestone"
        icon="milestone"
        value={milestone === null ? [] : [String(milestone)]}
        onClear={() => setMilestone(null)}
      >
        <RadioGroup
          label="Milestone"
          options={milestoneOptions}
          value={milestone}
          onValueChange={setMilestone}
        />
      </FilterChip>
    </div>
  );
}
