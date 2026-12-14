<script setup lang="ts">
import { SaveStatus } from '@artisanpack-ui/vue';
import { onBeforeUnmount, onMounted, ref } from 'vue';

defineProps<{ pending: number; savedAt?: Date }>();

const online = ref(true);
const update = () => (online.value = navigator.onLine);

onMounted(() => {
  update();
  window.addEventListener('online', update);
  window.addEventListener('offline', update);
});
onBeforeUnmount(() => {
  window.removeEventListener('online', update);
  window.removeEventListener('offline', update);
});
</script>

<template>
  <SaveStatus
    size="sm"
    :status="online ? 'saved' : 'offline'"
    :saved-at="savedAt"
    :queued="pending"
  />
</template>
