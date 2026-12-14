import { FilterChip } from '@artisanpack-ui/react';

export default function StatesExample() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      <FilterChip label="Assignee" />
      <FilterChip label="Status" value={['Open']} />
      <FilterChip label="Label" value={['Bug', 'Docs', 'Feature', 'Chore']} />
      <FilterChip label="Sort" value={['Newest']} clearable={false} />
      <FilterChip label="Author" disabled />
      <FilterChip label="Type" value={['Issue']} size="sm" />
    </div>
  );
}
