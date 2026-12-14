<script setup lang="ts">
import { Markdown, PageHeader, SaveStatus } from '@artisanpack-ui/vue';
import { ref, watch } from 'vue';

const props = defineProps<{
  note: { title: string; body: string };
  save: (body: string) => Promise<void>;
}>();

const body = ref(props.note.body);
const status = ref<'idle' | 'saving' | 'saved' | 'error'>('idle');
const savedAt = ref<Date>();
let timer: ReturnType<typeof setTimeout> | undefined;

watch(body, (next) => {
  clearTimeout(timer);
  timer = setTimeout(async () => {
    status.value = 'saving';
    try {
      await props.save(next);
      savedAt.value = new Date();
      status.value = 'saved';
    } catch {
      status.value = 'error';
    }
  }, 1000);
});
</script>

<template>
  <PageHeader :title="note.title">
    <template #meta>
      <SaveStatus :status="status" :saved-at="savedAt" />
    </template>
  </PageHeader>
  <Markdown v-model:source="body" mode="write" />
</template>
