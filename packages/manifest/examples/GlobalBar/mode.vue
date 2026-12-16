<script setup lang="ts">
import { computed, ref } from 'vue';
import { GlobalBar } from '@artisanpack-ui/vue';
import { parseReportState } from '@artisanpack-ui/behavior';

// Eight filters, and bots included through a package's own parameter.
const report = ref(
  parseReportState(
    '?site=acme-com&range=28d&tz=America%2FChicago&cmp=previous' +
      '&f=country:is:US&f=device:is:mobile&f=source:is:google.com&f=page:contains:%2Fdocs' +
      '&f=browser:is_not:Safari&f=campaign:is:spring-sale&f=goal:completed:Signup&f=entry:is:%2Fpricing' +
      '&bots=include',
  ),
);

const mode = computed(() =>
  report.value.params.some(([key, value]) => key === 'bots' && value === 'include')
    ? {
        label: 'Bots included.',
        description: '9,870 bot sessions are counted in every number on this page.',
        action: 'Exclude bots',
        icon: 'bot',
      }
    : undefined,
);

function excludeBots() {
  report.value = { ...report.value, params: report.value.params.filter(([key]) => key !== 'bots') };
}
</script>

<template>
  <GlobalBar
    v-model="report"
    time-zone-label="America/Chicago · UTC−06:00"
    :mode="mode"
    @mode-exit="excludeBots"
  />
</template>
