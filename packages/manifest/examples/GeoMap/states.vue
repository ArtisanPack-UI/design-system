<script setup lang="ts">
import { GeoMap } from '@artisanpack-ui/vue';
</script>

<template>
  <GeoMap title="Visitors by country" :data="[]" state="unknown" />
  <GeoMap title="Visitors by region" layout="us" :data="[]" state="unavailable" />
</template>
