import { Card, Input, LockedField, SettingsLayout, SettingsSection } from '@artisanpack-ui/react';

const sections = [
  { id: 'home', label: 'All settings', href: '/analytics/settings', icon: 'settings' },
  {
    id: 'forwarders',
    label: 'Send data elsewhere',
    href: '/analytics/settings/forwarders',
    icon: 'share-2',
  },
];

export default function ErrorsExample({ save }: { save: () => Promise<void> }) {
  return (
    <SettingsLayout
      sections={sections}
      current="forwarders"
      title="Send data elsewhere"
      changes={[{ label: 'Measurement ID', summary: 'UA-1234567-1' }]}
      errors={[
        {
          field: 'measurement-id',
          message: 'Measurement ID starts with G- followed by 10 letters or digits.',
        },
      ]}
      onSave={save}
    >
      <Card>
        <SettingsSection
          title="Google Analytics 4"
          description="Forward page views and events as they arrive."
          changed
        >
          <Input
            id="measurement-id"
            label="Measurement ID"
            defaultValue="UA-1234567-1"
            error="Starts with G- followed by 10 letters or digits. UA- IDs belong to the old Universal Analytics."
          />
        </SettingsSection>
        <SettingsSection title="How long to keep data">
          <LockedField
            label="Raw events"
            value="24 months"
            file="config/analytics.php"
            source="analytics.retention.raw_events"
          />
        </SettingsSection>
      </Card>
    </SettingsLayout>
  );
}
