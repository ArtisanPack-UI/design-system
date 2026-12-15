<script setup lang="ts">
import { ref } from 'vue';
import type { EventLogEntry } from '@artisanpack-ui/behavior';
import { EventLog } from '@artisanpack-ui/vue';

// `events` is the latest list from polling; ids already shown are skipped.
defineProps<{ events: EventLogEntry[] }>();
const paused = ref(false);
</script>

<template>
  <EventLog v-model:paused="paused" :entries="events" locale="en-US" time-zone="America/Chicago" />
</template>
