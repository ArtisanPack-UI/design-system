<script setup lang="ts">
import type { ReportDimension, ReportPage, ReportState } from '@artisanpack-ui/behavior';
import { GlobalBar, PageHeader, ReportShell } from '@artisanpack-ui/vue';

defineProps<{ pages: ReportPage[]; dimensions: ReportDimension[]; report: ReportState }>();
const emit = defineEmits<{ 'update:report': [report: ReportState] }>();
</script>

<template>
  <ReportShell :pages="pages" label="Analytics reports" embedded>
    <template #page-header>
      <PageHeader title="Analytics" description="Overview of acme.com for the selected period." />
    </template>
    <template #global-bar>
      <GlobalBar
        :value="report"
        :dimensions="dimensions"
        @value-change="emit('update:report', $event.state)"
      />
    </template>

    <slot />
  </ReportShell>
</template>
