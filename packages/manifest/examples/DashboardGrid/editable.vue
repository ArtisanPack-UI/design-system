<script setup lang="ts">
import { ref } from 'vue';
import { Button, DashboardGrid, DashboardWidget, Stat } from '@artisanpack-ui/vue';
import type { DashboardLayout } from '@artisanpack-ui/vue';

const allWidgets = [
  { id: 'revenue', title: 'Revenue', description: 'This month', value: '$48,200', change: '+12%' },
  { id: 'orders', title: 'Orders', description: 'This month', value: '1,284', change: '+4%' },
  { id: 'visitors', title: 'Visitors', description: 'Last 7 days', value: '18,930', change: '-2%' },
];

// Load it per user and save it when it changes.
const layout = ref<DashboardLayout>([
  { id: 'revenue', x: 0, y: 0, w: 4, h: 4, size: 'm' },
  { id: 'orders', x: 4, y: 0, w: 4, h: 4, size: 'm' },
  { id: 'visitors', x: 8, y: 0, w: 4, h: 4, size: 'm' },
]);
const editing = ref(false);
// Removing a widget is the app's call: drop it from what you render.
const widgets = ref(allWidgets);
const remove = (id: string) => {
  widgets.value = widgets.value.filter((widget) => widget.id !== id);
};
</script>

<template>
  <div style="display: grid; gap: 16px">
    <div style="display: flex; justify-content: flex-end">
      <Button :variant="editing ? 'solid' : 'outline'" @click="editing = !editing">
        {{ editing ? 'Done' : 'Edit dashboard' }}
      </Button>
    </div>
    <DashboardGrid
      v-model:layout="layout"
      :editing="editing"
      label="Store overview"
      @remove="remove"
    >
      <DashboardWidget
        v-for="widget in widgets"
        :key="widget.id"
        :widget-id="widget.id"
        :title="widget.title"
        :description="widget.description"
      >
        <Stat :value="widget.value" :change="widget.change" />
      </DashboardWidget>
    </DashboardGrid>
  </div>
</template>
