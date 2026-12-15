<script setup lang="ts">
import { formatNumber } from '@artisanpack-ui/behavior';
import { Stat } from '@artisanpack-ui/vue';

defineProps<{ visitorsNow: number }>();
</script>

<template>
  <Stat label="Visitors right now" :value="formatNumber(visitorsNow)" live bare />
</template>
