<script setup lang="ts">
import { ref } from 'vue';
import { Button, ConditionBuilder } from '@artisanpack-ui/vue';
import {
  validateConditions,
  type Condition,
  type ConditionErrors,
  type ConditionProperty,
} from '@artisanpack-ui/behavior';

const properties: ConditionProperty[] = [
  { key: 'seats', label: 'Seats', type: 'number' },
  { key: 'coupon', label: 'Coupon' },
];

const conditions = ref<Condition[]>([
  { id: 'c1', property: 'seats', operator: 'gt', value: 'ten' },
  { id: 'c2', property: 'coupon', operator: 'is', value: '' },
]);
const errors = ref<ConditionErrors>({});
</script>

<template>
  <ConditionBuilder v-model="conditions" :properties="properties" :errors="errors" />
  <Button @click="errors = validateConditions(conditions, properties)">Save goal</Button>
</template>
