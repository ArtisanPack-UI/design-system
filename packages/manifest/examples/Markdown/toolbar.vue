<script setup lang="ts">
import { Markdown } from '@artisanpack-ui/vue';
import { ref } from 'vue';

const props = defineProps<{ initial: string }>();

const notes = ref(props.initial);
</script>

<template>
  <Markdown
    v-model:source="notes"
    mode="write"
    :toolbar="['bold', 'italic', '|', 'bulletList', 'taskList', '|', 'link']"
    :shortcuts="{ link: 'mod+shift+k', focusToolbar: 'alt+shift+f' }"
  />
</template>
