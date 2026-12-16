<script setup lang="ts">
import { ref, watch } from 'vue';
import { announceFrom } from '@artisanpack-ui/behavior';
import { Button, Stat } from '@artisanpack-ui/vue';

const props = defineProps<{ now: number; site: string; summary: string }>();
const root = ref<HTMLElement | null>(null);
let said = { count: props.now, at: Date.now() };

watch(
  () => props.now,
  (now) => {
    const meaningful = Math.abs(now - said.count) >= Math.max(5, said.count * 0.2);
    if (meaningful && Date.now() - said.at >= 60_000 && root.value) {
      // Whole sentences, not a spliced "up"/"down", so each stays translatable.
      announceFrom(
        root.value,
        now > said.count
          ? `${now} visitors on ${props.site} now, up from ${said.count}.`
          : `${now} visitors on ${props.site} now, down from ${said.count}.`,
      );
      said = { count: now, at: Date.now() };
    }
  },
);
</script>

<template>
  <div ref="root">
    <Stat label="Visitors right now" :value="now" live />
    <Button
      variant="ghost"
      size="sm"
      @click="announceFrom($event.currentTarget as Element, summary)"
    >
      Read summary
    </Button>
  </div>
</template>
