<script setup lang="ts">
import type { ReportPage } from '@artisanpack-ui/behavior';
import { GlobalBar, PageHeader, ReportShell } from '@artisanpack-ui/vue';

defineProps<{ pages: ReportPage[] }>();
</script>

<template>
  <ReportShell :pages="pages" label="Analytics reports" embedded>
    <template #page-header>
      <PageHeader title="Analytics" description="Overview of acme.com for the selected period." />
    </template>
    <template #global-bar><GlobalBar /></template>

    <slot />
  </ReportShell>
</template>
