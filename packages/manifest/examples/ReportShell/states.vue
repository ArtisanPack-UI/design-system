<script setup lang="ts">
import type { ReportDimension, ReportPage, ReportState } from '@artisanpack-ui/behavior';
import {
  Alert,
  EmptyState,
  ErrorState,
  GlobalBar,
  PageHeader,
  ReportShell,
} from '@artisanpack-ui/vue';

defineProps<{
  pages: ReportPage[];
  state: 'ready' | 'loading' | 'refreshing' | 'stale' | 'empty' | 'error';
  dimensions: ReportDimension[];
  report: ReportState;
}>();
const emit = defineEmits<{ 'update:report': [report: ReportState] }>();
</script>

<template>
  <ReportShell :pages="pages" :state="state" label="Analytics">
    <template #global-bar>
      <GlobalBar
        :value="report"
        :dimensions="dimensions"
        @value-change="emit('update:report', $event.state)"
      />
    </template>
    <template #page-header><PageHeader title="Overview" /></template>
    <template v-if="state === 'stale'" #notice>
      <Alert color="info" title="Still processing the last hour">
        Numbers after 1:00 pm will rise by up to 10% as events finish processing.
      </Alert>
    </template>
    <template #empty-state><EmptyState title="No visits in this range" /></template>
    <template #error-state><ErrorState title="This report couldn’t load" /></template>

    <slot />
  </ReportShell>
</template>
