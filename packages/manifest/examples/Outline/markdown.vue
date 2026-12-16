<script setup lang="ts">
import { Markdown, Outline } from '@artisanpack-ui/vue';
import { ref, useTemplateRef } from 'vue';

const props = defineProps<{ initial: string }>();

const body = ref(props.initial);
const note = useTemplateRef<HTMLElement>('note');
</script>

<template>
  <div class="note-layout">
    <Outline :target="note" layout="collapsible" :max-level="4" />
    <div ref="note">
      <Markdown v-model:source="body" mode="split" />
    </div>
  </div>
</template>
