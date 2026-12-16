<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { GlobalBar } from '@artisanpack-ui/vue';
import {
  parseReportState,
  pushReportState,
  reportToday,
  type ReportChange,
  type ReportDimension,
} from '@artisanpack-ui/behavior';

const dimensions: ReportDimension[] = [
  {
    key: 'country',
    label: 'Country',
    group: 'Audience',
    values: [
      { value: 'US', label: 'United States' },
      { value: 'DE', label: 'Germany' },
    ],
  },
  { key: 'device', label: 'Device', group: 'Audience' },
  { key: 'page', label: 'Page', group: 'Content', type: 'url' },
];

// No window on the server: read the URL once mounted (or pass the request's query string).
const report = ref(parseReportState('', { dimensions }));

function onChange({ state }: ReportChange) {
  report.value = state;
  pushReportState(state);
}

// Back and Forward restore the state the URL holds.
const onPop = () => (report.value = parseReportState(window.location.search, { dimensions }));
onMounted(() => {
  onPop();
  window.addEventListener('popstate', onPop);
});
onBeforeUnmount(() => window.removeEventListener('popstate', onPop));
</script>

<template>
  <GlobalBar
    :value="report"
    :dimensions="dimensions"
    :today="reportToday(report.timeZone)"
    time-zone-label="America/Chicago · UTC−06:00"
    @value-change="onChange"
  />
</template>
