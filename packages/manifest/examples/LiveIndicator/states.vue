<script setup lang="ts">
import { LiveIndicator } from '@artisanpack-ui/vue';

const now = Date.now();
</script>

<template>
  <LiveIndicator :updated-at="now - 3_000" />
  <LiveIndicator state="updating" />
  <LiveIndicator state="paused" :updated-at="now - 120_000" />
  <LiveIndicator state="hidden" />
  <LiveIndicator state="error" :updated-at="now - 45_000" :retry-in="10" />
  <LiveIndicator size="sm" :updated-at="now - 3_000" />
</template>
