<script setup lang="ts">
import type { ReportDimension, ReportPage, ReportState } from '@artisanpack-ui/behavior';
import { Button, GlobalBar, PageHeader, ReportShell } from '@artisanpack-ui/vue';

const pages: ReportPage[] = [
  { id: 'overview', label: 'Overview', href: '/analytics', icon: 'house' },
  {
    id: 'acquisition',
    label: 'Acquisition',
    href: '/analytics/acquisition',
    icon: 'trending-up',
    group: 'reports',
    order: 10,
  },
  // Registered by artisanpack-ui/forms.
  {
    id: 'forms',
    label: 'Forms',
    href: '/analytics/forms',
    icon: 'file-text',
    group: 'reports',
    package: 'artisanpack-ui/forms',
  },
  {
    id: 'settings',
    label: 'Settings',
    href: '/analytics/settings',
    icon: 'settings',
    utility: true,
  },
];

// The report state comes from the URL: see the GlobalBar report example.
defineProps<{
  state: 'ready' | 'loading' | 'refreshing' | 'stale' | 'empty' | 'error';
  dimensions: ReportDimension[];
  report: ReportState;
}>();
const emit = defineEmits<{ 'update:report': [report: ReportState] }>();
</script>

<template>
  <ReportShell
    :pages="pages"
    :groups="[{ id: 'reports', label: 'Reports' }]"
    current="/analytics"
    label="Analytics"
    :state="state"
    collapsible
  >
    <template #brand>Analytics</template>
    <template #global-bar>
      <GlobalBar
        :value="report"
        :dimensions="dimensions"
        @value-change="emit('update:report', $event.state)"
      />
    </template>
    <template #page-header>
      <PageHeader
        title="Overview"
        description="How visitors found and used acme.com in the selected period."
      />
    </template>
    <template #mobile-actions>
      <Button variant="outline" size="sm">acme.com</Button>
    </template>

    <slot />
  </ReportShell>
</template>
