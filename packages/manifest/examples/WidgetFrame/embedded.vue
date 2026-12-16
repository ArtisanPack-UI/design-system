<script setup lang="ts">
import { Table, WidgetFrame } from '@artisanpack-ui/vue';

const headers = [
  { key: 'page', label: 'Page' },
  { key: 'sessions', label: 'Sessions', numeric: true },
];

const pages = [
  { page: '/', sessions: '10,584' },
  { page: '/pricing', sessions: '5,281' },
  { page: '/docs/getting-started', sessions: '4,192' },
];
</script>

<template>
  <WidgetFrame
    title="Top pages"
    :heading-level="2"
    scope="acme.com · Last 28 days vs previous 28"
    report-href="/admin/analytics/pages?f=country:is:US"
    report-label="Open in Analytics"
    :filters="['Country is United States']"
  >
    <Table :headers="headers" :rows="pages" label="Top pages" />
    <template #footer>Click a page to open it in Analytics</template>
  </WidgetFrame>
</template>
