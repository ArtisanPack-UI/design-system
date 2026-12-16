<script setup lang="ts">
import { Button, LiveIndicator, PageHeader } from '@artisanpack-ui/vue';
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';

const props = defineProps<{ site: string; load: () => Promise<void> }>();

type State = 'live' | 'paused' | 'hidden' | 'updating' | 'error';
const RETRIES = [10, 20, 30];

const state = ref<State>('updating');
const updatedAt = ref<Date>();
const retryIn = ref<number>();
const stopped = computed(() => state.value === 'paused' || state.value === 'hidden');

let timer: ReturnType<typeof setTimeout> | undefined;
let failures = 0;

// Poll every 5 seconds; on errors keep the last good numbers and retry after 10, 20, then 30 seconds.
async function poll() {
  try {
    await props.load();
    failures = 0;
    updatedAt.value = new Date();
    state.value = 'live';
    timer = setTimeout(poll, 5_000);
  } catch {
    const wait = RETRIES[Math.min(failures++, RETRIES.length - 1)] ?? 30;
    retryIn.value = wait;
    state.value = 'error';
    timer = setTimeout(poll, wait * 1_000);
  }
}

watch(
  stopped,
  (isStopped) => {
    clearTimeout(timer);
    failures = 0;
    if (!isStopped) timer = setTimeout(poll, 0);
  },
  { immediate: true },
);

// Stop while the tab is hidden; on return, fetch once at once, then go on.
function onVisibility() {
  if (state.value !== 'paused') state.value = document.hidden ? 'hidden' : 'updating';
}
onMounted(() => document.addEventListener('visibilitychange', onVisibility));
onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', onVisibility);
  clearTimeout(timer);
});
</script>

<template>
  <PageHeader
    title="Realtime"
    :description="`Who is on ${site} right now. Updates every 5 seconds.`"
  >
    <template #actions>
      <LiveIndicator
        :state="state"
        :updated-at="updatedAt"
        :retry-in="retryIn"
        :strings="{
          announcePaused: 'Realtime paused.',
          announceResumed: 'Realtime updating again.',
          announceError: 'Realtime can\'t update. Retrying in {seconds} seconds.',
          announceErrorOne: 'Realtime can\'t update. Retrying in {seconds} second.',
        }"
      />
      <Button
        variant="outline"
        size="sm"
        :icon="state === 'paused' ? 'play' : 'pause'"
        @click="state = state === 'paused' ? 'updating' : 'paused'"
      >
        {{ state === 'paused' ? 'Resume updates' : 'Pause updates' }}
      </Button>
    </template>
  </PageHeader>
</template>
