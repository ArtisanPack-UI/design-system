<script setup lang="ts">
import { computed, ref } from 'vue';
import type { SettingsChange } from '@artisanpack-ui/behavior';
import { Card, SettingsLayout, SettingsSection, Toggle } from '@artisanpack-ui/vue';

const props = defineProps<{
  save: (events: { scroll: boolean; video: boolean }) => Promise<void>;
}>();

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

// What the server has: changes are measured against it, and Discard goes back to it.
const saved = ref({ scroll: true, video: true });
const events = ref({ ...saved.value });
const saving = ref(false);
const changes = computed<SettingsChange[]>(() =>
  events.value.video === saved.value.video
    ? []
    : [{ id: 'video', label: 'Video tracking', summary: events.value.video ? 'on' : 'off' }],
);

async function save() {
  const submitted = { ...events.value };
  saving.value = true;
  try {
    await props.save(submitted);
    saved.value = submitted;
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <SettingsLayout
    :sections="sections"
    current="tracked"
    title="What gets tracked"
    description="Auto-events, query parameters, excluded paths, bots and your own traffic. Applies to acme.com."
    :changes="changes"
    :saving="saving"
    @discard="events = { ...saved }"
    @save="save"
  >
    <Card>
      <SettingsSection
        title="Built-in events"
        description="On by default. Each can be turned off for this site."
        :changed="changes.length > 0"
      >
        <Toggle
          v-model:checked="events.video"
          label="Video"
          description="Plays and progress for embedded videos."
        />
      </SettingsSection>
    </Card>
  </SettingsLayout>
</template>
