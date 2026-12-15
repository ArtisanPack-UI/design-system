<script setup lang="ts">
import type { EventLogEntry } from '@artisanpack-ui/behavior';
import { EventLog, WidgetFrame } from '@artisanpack-ui/vue';

defineProps<{ events: EventLogEntry[] }>();
</script>

<template>
  <WidgetFrame title="Recent events">
    <EventLog :entries="events" />
  </WidgetFrame>
</template>
