<script setup lang="ts">
import { GeoMap } from '@artisanpack-ui/vue';

const states = [
  { code: 'US-CA', value: 2140 },
  { code: 'US-TX', value: 1320 },
  { code: 'US-NY', value: 1190 },
  { code: 'US-IL', value: 610 },
  { code: 'US-WA', value: 540 },
];
const german = [
  { code: 'DE-BE', value: 812, label: 'Berlin' },
  { code: 'DE-BY', value: 640, label: 'Bayern' },
  { code: 'DE-HH', value: 310, label: 'Hamburg' },
];
</script>

<template>
  <GeoMap title="Visitors by state" :data="states" dimension="Region" />
  <GeoMap title="Visitors by state" layout="rank" :data="german" />
</template>
