import { Card, SettingsSection, Toggle } from '@artisanpack-ui/react';

export default function GroupExample() {
  return (
    <Card>
      <SettingsSection
        title="Paths and your own traffic"
        description="Left out before anything is stored."
        changed
      >
        <Toggle label="Don't count signed-in users who can manage settings" defaultChecked />
        <Toggle label="Don't count local and staging environments" />
      </SettingsSection>
      <SettingsSection title="Bot detection" description="Scoring and the threshold.">
        <Toggle label="Detect bots" defaultChecked />
      </SettingsSection>
    </Card>
  );
}
