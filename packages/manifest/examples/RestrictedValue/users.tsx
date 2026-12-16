import { RestrictedValue, Table } from '@artisanpack-ui/react';

const headers = [
  { key: 'key', label: 'User key' },
  { key: 'sessions', label: 'Sessions', numeric: true },
];
const rows = [
  { key: 'u_7f3a91c2', sessions: 9 },
  { key: 'u_2c81d0e4', sessions: 4 },
];

export default function UsersExample({ canSeeNames = false }: { canSeeNames?: boolean }) {
  return (
    <div style={{ display: 'grid', gap: 24 }}>
      <div style={{ display: 'grid', gap: 4 }}>
        <strong style={{ fontFamily: 'var(--apui-font-family-mono)' }}>u_7f3a91c2</strong>
        {!canSeeNames && (
          <RestrictedValue>Name and email need the "View user-level data" ability</RestrictedValue>
        )}
      </div>
      <div style={{ display: 'grid', gap: 12 }}>
        {!canSeeNames && (
          <RestrictedValue variant="notice">
            Names and emails are hidden. Viewing them needs the "View user-level data" ability; a
            site owner can grant it.
          </RestrictedValue>
        )}
        <Table label="Users" headers={headers} rows={rows} />
      </div>
    </div>
  );
}
