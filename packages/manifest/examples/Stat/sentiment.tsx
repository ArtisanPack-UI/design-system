import { formatDelta } from '@artisanpack-ui/behavior';
import { Grid, Stat } from '@artisanpack-ui/react';

export default function SentimentExample() {
  // Bounce rate falling is good: the arrow points down, the color is positive.
  const bounce = formatDelta(0.413, 0.439, { kind: 'points', goodWhen: 'down' });
  return (
    <Grid columns={4}>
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
        delta={bounce.text}
        trend={bounce.trend ?? undefined}
        sentiment={bounce.sentiment}
        description="vs previous 28 days"
      />
      <Stat
        label="Goal completions"
        value="312"
        deltaState="new"
        description="vs previous 28 days"
      />
      <Stat
        label="Scroll depth"
        value="62%"
        deltaState="missing"
        description="vs previous 28 days"
      />
    </Grid>
  );
}
