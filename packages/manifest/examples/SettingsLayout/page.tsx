import { useState } from 'react';
import type { SettingsChange } from '@artisanpack-ui/behavior';
import { Card, SettingsLayout, SettingsSection, Toggle } from '@artisanpack-ui/react';

const sections = [
  { id: 'home', label: 'All settings', href: '/analytics/settings', icon: 'settings' },
  {
    id: 'tracking',
    label: 'Get tracking working',
    href: '/analytics/settings/tracking',
    icon: 'activity',
  },
  {
    id: 'privacy',
    label: 'Privacy and consent',
    href: '/analytics/settings/privacy',
    icon: 'shield',
  },
  {
    id: 'tracked',
    label: 'What gets tracked',
    href: '/analytics/settings/tracked',
    icon: 'mouse-pointer',
  },
  {
    id: 'retention',
    label: 'Keep or delete data',
    href: '/analytics/settings/retention',
    icon: 'archive',
  },
];

const saved = { scroll: true, video: true };

export default function PageExample({ save }: { save: (events: typeof saved) => Promise<void> }) {
  const [events, setEvents] = useState(saved);
  const [saving, setSaving] = useState(false);
  const changes: SettingsChange[] =
    events.video === saved.video
      ? []
      : [{ id: 'video', label: 'Video tracking', summary: events.video ? 'on' : 'off' }];

  return (
    <SettingsLayout
      sections={sections}
      current="tracked"
      title="What gets tracked"
      description="Auto-events, query parameters, excluded paths, bots and your own traffic. Applies to acme.com."
      changes={changes}
      saving={saving}
      onDiscard={() => setEvents(saved)}
      onSave={async () => {
        setSaving(true);
        await save(events);
        setSaving(false);
      }}
    >
      <Card>
        <SettingsSection
          title="Built-in events"
          description="On by default. Each can be turned off for this site."
          changed={changes.length > 0}
        >
          <Toggle
            label="Video"
            hint="Plays and progress for embedded videos."
            checked={events.video}
            onCheckedChange={(video) => setEvents({ ...events, video })}
          />
        </SettingsSection>
      </Card>
    </SettingsLayout>
  );
}
