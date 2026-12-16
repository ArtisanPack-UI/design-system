<script setup lang="ts">
import { ref } from 'vue';
import { Button, DashboardGrid, DashboardWidget, EmptyState } from '@artisanpack-ui/vue';
import type { DashboardLayout } from '@artisanpack-ui/vue';

const layout = ref<DashboardLayout>([
  { id: 'revenue', x: 0, y: 0, w: 4, h: 4, size: 'm' },
  { id: 'goals', x: 4, y: 0, w: 4, h: 4, size: 'm' },
  { id: 'orders', x: 8, y: 0, w: 4, h: 4, size: 'm' },
]);
</script>

<template>
  <DashboardGrid v-model:layout="layout" label="Store overview">
    <DashboardWidget widget-id="revenue" title="Revenue" loading />
    <DashboardWidget widget-id="goals" title="Goals" empty>
      <template #empty-state>
        <EmptyState title="No goals yet">
          <template #actions>
            <Button size="sm">Add a goal</Button>
          </template>
        </EmptyState>
      </template>
    </DashboardWidget>
    <DashboardWidget widget-id="orders" title="Orders" error="Couldn't load orders.">
      <template #footer>
        <Button size="sm" variant="ghost">Try again</Button>
      </template>
    </DashboardWidget>
  </DashboardGrid>
</template>
