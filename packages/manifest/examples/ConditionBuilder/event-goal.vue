<script setup lang="ts">
import { ref } from 'vue';
import { ConditionBuilder } from '@artisanpack-ui/vue';
import type { Condition, ConditionProperty } from '@artisanpack-ui/behavior';

const properties: ConditionProperty[] = [
  {
    key: 'plan',
    label: 'Plan',
    type: 'enum',
    values: [
      { value: 'pro', label: 'Pro' },
      { value: 'team', label: 'Team' },
    ],
  },
  { key: 'seats', label: 'Seats', type: 'number' },
  { key: 'referrer', label: 'Referrer', type: 'url' },
  { key: 'card_number', label: 'Card number', filterable: false },
];

const conditions = ref<Condition[]>([{ id: 'c1', property: 'plan', operator: 'is', value: 'pro' }]);
</script>

<template>
  <ConditionBuilder
    v-model="conditions"
    :properties="properties"
    :max="5"
    label="Conditions (optional)"
    hint="Only properties the event registry marks as filterable."
  />
</template>
