<script setup lang="ts">
import { Outline } from '@artisanpack-ui/vue';

defineProps<{ headings: { id: string; label: string; level: number }[] }>();
</script>

<template>
  <Outline :items="headings" title="In this article" />
</template>
