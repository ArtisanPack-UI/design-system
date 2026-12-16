import { Alert, Button, Skeleton, Stat, WidgetFrame } from '@artisanpack-ui/react';

export default function StatesExample() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 16 }}>
      <WidgetFrame
        title="Visitors"
        size="compact"
        state="loading"
        loadingState={
          <>
            <Skeleton shape="text" style={{ inlineSize: '40%' }} />
            <Skeleton style={{ blockSize: 32, inlineSize: '60%' }} />
          </>
        }
      />
      <WidgetFrame title="Pageviews" size="compact" state="refreshing">
        <Stat label="Pageviews" value="41,208" />
      </WidgetFrame>
      <WidgetFrame
        title="Visitors today"
        size="compact"
        state="stale"
        footer="Last hour still counting · 2 min ago"
      >
        <Stat label="Visitors today" value="1,204" />
      </WidgetFrame>
      <WidgetFrame title="Goals" state="empty" emptyText="No goal completions in this period." />
      <WidgetFrame
        title="Top sources"
        state="error"
        errorState={
          <Alert
            color="error"
            title="Couldn't load top sources."
            actions={
              <Button size="sm" variant="outline">
                Try again
              </Button>
            }
          />
        }
      />
    </div>
  );
}
