<script setup lang="ts">
import { Markdown, PageHeader, SaveStatus } from '@artisanpack-ui/vue';
import { onBeforeUnmount, ref, watch } from 'vue';

const props = defineProps<{
  note: { title: string; body: string };
  save: (body: string) => Promise<void>;
}>();

const body = ref(props.note.body);
const status = ref<'idle' | 'saving' | 'saved' | 'error'>('idle');
const savedAt = ref<Date>();
// What storage holds, and which save is current.
let stored = props.note.body;
let generation = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

watch(body, (next) => {
  clearTimeout(timer);
  if (next === stored) return;
  timer = setTimeout(async () => {
    const current = ++generation;
    status.value = 'saving';
    try {
      await props.save(next);
      if (current !== generation) return;
      stored = next;
      savedAt.value = new Date();
      status.value = 'saved';
    } catch {
      if (current === generation) status.value = 'error';
    }
  }, 1000);
});

onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <PageHeader :title="note.title">
    <template #meta>
      <SaveStatus :status="status" :saved-at="savedAt" />
    </template>
  </PageHeader>
  <Markdown v-model:source="body" mode="write" />
</template>
