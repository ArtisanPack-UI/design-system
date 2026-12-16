<script setup lang="ts">
import { Card, Input, LockedField, SettingsLayout, SettingsSection } from '@artisanpack-ui/vue';

defineEmits<{ save: [] }>();

const sections = [
  { id: 'home', label: 'All settings', href: '/analytics/settings', icon: 'settings' },
  {
    id: 'forwarders',
    label: 'Send data elsewhere',
    href: '/analytics/settings/forwarders',
    icon: 'share-2',
  },
];
const errors = [
  {
    field: 'measurement-id',
    message: 'Measurement ID starts with G- followed by 10 letters or digits.',
  },
];
</script>

<template>
  <SettingsLayout
    :sections="sections"
    current="forwarders"
    title="Send data elsewhere"
    :changes="[{ label: 'Measurement ID', summary: 'UA-1234567-1' }]"
    :errors="errors"
    @save="$emit('save')"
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
          default-value="UA-1234567-1"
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
</template>
