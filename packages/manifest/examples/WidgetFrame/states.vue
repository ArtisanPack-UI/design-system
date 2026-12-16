<script setup lang="ts">
import { Alert, Button, Skeleton, Stat, WidgetFrame } from '@artisanpack-ui/vue';
</script>

<template>
  <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px">
    <WidgetFrame title="Visitors" size="compact" state="loading">
      <template #loading-state>
        <Skeleton shape="text" style="inline-size: 40%" />
        <Skeleton style="block-size: 32px; inline-size: 60%" />
      </template>
    </WidgetFrame>
    <WidgetFrame title="Pageviews" size="compact" state="refreshing">
      <Stat label="Pageviews" value="41,208" />
    </WidgetFrame>
    <WidgetFrame title="Visitors today" size="compact" state="stale">
      <Stat label="Visitors today" value="1,204" />
      <template #footer>Last hour still counting · 2 min ago</template>
    </WidgetFrame>
    <WidgetFrame title="Goals" state="empty" empty-text="No goal completions in this period." />
    <WidgetFrame title="Top sources" state="error">
      <template #error-state>
        <Alert color="error" title="Couldn't load top sources.">
          <template #actions>
            <Button size="sm" variant="outline">Try again</Button>
          </template>
        </Alert>
      </template>
    </WidgetFrame>
  </div>
</template>
