import { useEffect, useRef } from 'react';
import { announceFrom } from '@artisanpack-ui/behavior';
import { Button, Stat } from '@artisanpack-ui/react';

export default function RealtimeExample({
  now,
  site,
  summary,
}: {
  now: number;
  site: string;
  summary: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const said = useRef({ count: now, at: Date.now() });

  useEffect(() => {
    const last = said.current;
    const meaningful = Math.abs(now - last.count) >= Math.max(5, last.count * 0.2);
    if (meaningful && Date.now() - last.at >= 60_000 && root.current) {
      // Whole sentences, not a spliced "up"/"down", so each stays translatable.
      announceFrom(
        root.current,
        now > last.count
          ? `${now} visitors on ${site} now, up from ${last.count}.`
          : `${now} visitors on ${site} now, down from ${last.count}.`,
      );
      said.current = { count: now, at: Date.now() };
    }
  }, [now, site]);

  return (
    <div ref={root}>
      <Stat label="Visitors right now" value={now} live />
      <Button variant="ghost" size="sm" onClick={(e) => announceFrom(e.currentTarget, summary)}>
        Read summary
      </Button>
    </div>
  );
}
