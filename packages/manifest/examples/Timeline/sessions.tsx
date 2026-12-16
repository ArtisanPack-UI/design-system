import { groupTimelineSessions, type TimelineSessionInput } from '@artisanpack-ui/behavior';
import { Timeline } from '@artisanpack-ui/react';

export default function SessionsExample({ sessions }: { sessions: TimelineSessionInput[] }) {
  const days = groupTimelineSessions(sessions, { locale: 'en-US', timeZone: 'America/Chicago' });
  return <Timeline variant="sessions" days={days} headingLevel={3} label="Sessions" />;
}
