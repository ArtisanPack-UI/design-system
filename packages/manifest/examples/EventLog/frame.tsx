import type { EventLogEntry } from '@artisanpack-ui/behavior';
import { EventLog, WidgetFrame } from '@artisanpack-ui/react';

export default function FrameExample({ events }: { events: EventLogEntry[] }) {
  return (
    <WidgetFrame title="Recent events">
      <EventLog entries={events} />
    </WidgetFrame>
  );
}
