import { useState } from 'react';
import type { EventLogEntry } from '@artisanpack-ui/behavior';
import { EventLog } from '@artisanpack-ui/react';

export default function RealtimeExample({ events }: { events: EventLogEntry[] }) {
  const [paused, setPaused] = useState(false);
  // `events` is the latest list from polling; ids already shown are skipped.
  return (
    <EventLog
      entries={events}
      locale="en-US"
      timeZone="America/Chicago"
      paused={paused}
      onPausedChange={setPaused}
    />
  );
}
