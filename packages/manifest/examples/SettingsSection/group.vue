<script setup lang="ts">
import { Card, SettingsSection, Toggle } from '@artisanpack-ui/vue';
</script>

<template>
  <Card>
    <SettingsSection
      title="Paths and your own traffic"
      description="Left out before anything is stored."
      changed
    >
      <Toggle label="Don't count signed-in users who can manage settings" :default-checked="true" />
      <Toggle label="Don't count local and staging environments" />
    </SettingsSection>
    <SettingsSection title="Bot detection" description="Scoring and the threshold.">
      <Toggle label="Detect bots" :default-checked="true" />
    </SettingsSection>
  </Card>
</template>
