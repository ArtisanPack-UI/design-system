<script setup lang="ts">
import { computed } from 'vue';
import { groupTimelineSessions, type TimelineSessionInput } from '@artisanpack-ui/behavior';
import { Timeline } from '@artisanpack-ui/vue';

const props = defineProps<{ sessions: TimelineSessionInput[] }>();
const days = computed(() =>
  groupTimelineSessions(props.sessions, { locale: 'en-US', timeZone: 'America/Chicago' }),
);
</script>

<template>
  <Timeline variant="sessions" :days="days" :heading-level="3" label="Sessions" />
</template>
