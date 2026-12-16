import { LockedField } from '@artisanpack-ui/react';

export default function SettingsExample() {
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <LockedField
        label="Tenant resolver"
        value="Domain"
        file="config/analytics.php"
        source="analytics.tenancy.resolver"
      />
      <LockedField
        label="Keep raw events for"
        value="13 months"
        source="analytics.retention.events"
      />
      <LockedField
        label="Global Privacy Control"
        value="Always honored"
        badge={false}
        reason="Analytics always honors Global Privacy Control, so it can't be turned off."
      />
    </div>
  );
}
