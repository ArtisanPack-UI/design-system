<script setup lang="ts">
import { ref } from 'vue';
import { Button, Card, Clipboard, SummaryCallout, Text } from '@artisanpack-ui/vue';

defineProps<{ writing?: boolean }>();

const open = ref(false);
const figures = [
  'Sessions: 24,615 against 22,418 in the previous 28 days (+9.8%).',
  'Organic search: +1,430 sessions, the largest change of any channel.',
  'Newsletter, 2–8 Dec: 3,224 sessions, from the annotation on the trend.',
];
</script>

<template>
  <Card>
    <SummaryCallout v-model:open="open" variant="ai" :state="writing ? 'writing' : 'ready'">
      Sessions are up <mark>10%</mark> on the previous 28 days, mostly from
      <mark>organic search</mark>.
      <template #caption>
        Written by AI from this report's totals. No visitor-level data is sent.
      </template>
      <template #explain>
        <ul>
          <li v-for="figure in figures" :key="figure">{{ figure }}</li>
        </ul>
        <Text size="sm" tone="muted">The numbers come from this report, not from the AI.</Text>
        <div style="display: flex; gap: 8px">
          <Clipboard
            value="Sessions are up 10% on the previous 28 days."
            size="xs"
            label="Copy summary"
          />
          <Button size="xs" variant="ghost" color="neutral">Use the plain summary</Button>
        </div>
      </template>
    </SummaryCallout>
  </Card>
</template>
