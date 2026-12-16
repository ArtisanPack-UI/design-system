<script setup lang="ts">
import { Table, TruncateMiddle } from '@artisanpack-ui/vue';

const pages = [
  { path: '/', views: 18240 },
  { path: '/blog/2026/11/how-we-measure-engaged-time-without-cookies', views: 1490 },
  { path: '/blog/cookieless-tracking-explained', views: 2140 },
];

const headers = [
  { key: 'path', label: 'Page' },
  { key: 'views', label: 'Views', numeric: true },
];
</script>

<template>
  <Table :headers="headers" :rows="pages">
    <template #cell-path="{ row }">
      <a :href="`/analytics/pages?path=${encodeURIComponent(row.path)}`">
        <TruncateMiddle :value="row.path" />
      </a>
    </template>
  </Table>
</template>
