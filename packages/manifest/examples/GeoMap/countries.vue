<script setup lang="ts">
import { ref } from 'vue';
import { GeoMap } from '@artisanpack-ui/vue';

const country = ref<string | null>(null);
const data = [
  { code: 'US', value: 8240 },
  { code: 'DE', value: 2592 },
  { code: 'GB', value: 1893 },
  { code: 'CA', value: 1509 },
  { code: 'FR', value: 864 },
];
</script>

<template>
  <GeoMap
    title="Visitors by country"
    description="The table is the primary view; the map pictures the same numbers."
    :data="data"
    dimension="Country"
    :selected="country ? [country] : []"
    @tile-select="country = $event.code === country ? null : $event.code"
  />
</template>
