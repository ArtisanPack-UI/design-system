<script setup lang="ts">
import { SaveStatus } from '@artisanpack-ui/vue';

const twoMinutesAgo = new Date(Date.now() - 2 * 60_000);
</script>

<template>
  <SaveStatus />
  <SaveStatus status="saving" />
  <SaveStatus status="saved" :saved-at="twoMinutesAgo" />
  <SaveStatus status="offline" :queued="3" />
  <SaveStatus status="error" />
  <SaveStatus status="conflict" />
</template>
