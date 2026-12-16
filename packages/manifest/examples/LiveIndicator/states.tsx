import { LiveIndicator } from '@artisanpack-ui/react';

export default function StatesExample({ now = Date.now() }: { now?: number }) {
  return (
    <>
      <LiveIndicator updatedAt={now - 3_000} />
      <LiveIndicator state="updating" />
      <LiveIndicator state="paused" updatedAt={now - 120_000} />
      <LiveIndicator state="hidden" />
      <LiveIndicator state="error" updatedAt={now - 45_000} retryIn={10} />
      <LiveIndicator size="sm" updatedAt={now - 3_000} />
    </>
  );
}
