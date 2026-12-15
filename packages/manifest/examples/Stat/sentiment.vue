<script setup lang="ts">
import { formatDelta } from '@artisanpack-ui/behavior';
import { Grid, Stat } from '@artisanpack-ui/vue';

// Bounce rate falling is good: the arrow points down, the color is positive.
const bounce = formatDelta(0.413, 0.439, { kind: 'points', goodWhen: 'down' });
</script>

<template>
  <Grid :columns="4">
    <Stat
      label="Visitors"
      value="18,240"
      delta="12.4%"
      trend="up"
      description="vs previous 28 days"
    />
    <Stat
      label="Bounce rate"
      value="41.3%"
      :delta="bounce.text"
      :trend="bounce.trend ?? undefined"
      :sentiment="bounce.sentiment"
      description="vs previous 28 days"
    />
    <Stat
      label="Goal completions"
      value="312"
      delta-state="new"
      description="vs previous 28 days"
    />
    <Stat
      label="Scroll depth"
      value="62%"
      delta-state="missing"
      description="vs previous 28 days"
    />
  </Grid>
</template>
