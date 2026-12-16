import { Button, LiveIndicator, PageHeader } from '@artisanpack-ui/react';
import { useEffect, useRef, useState } from 'react';

type State = 'live' | 'paused' | 'hidden' | 'updating' | 'error';

const RETRIES = [10, 20, 30];

export default function RealtimeExample({
  site,
  load,
}: {
  site: string;
  load: () => Promise<void>;
}) {
  const [state, setState] = useState<State>('updating');
  const [updatedAt, setUpdatedAt] = useState<Date>();
  const [retryIn, setRetryIn] = useState<number>();
  const loadRef = useRef(load);
  loadRef.current = load;

  // Stop while the tab is hidden; on return, fetch once at once, then go on.
  useEffect(() => {
    const onVisibility = () =>
      setState((current) =>
        current === 'paused' ? current : document.hidden ? 'hidden' : 'updating',
      );
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Poll every 5 seconds; on errors keep the last good numbers and retry after 10, 20, then 30 seconds.
  const stopped = state === 'paused' || state === 'hidden';
  useEffect(() => {
    if (stopped) return undefined;
    let failures = 0;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        await loadRef.current();
        failures = 0;
        setUpdatedAt(new Date());
        setState('live');
        timer = setTimeout(poll, 5_000);
      } catch {
        const wait = RETRIES[Math.min(failures++, RETRIES.length - 1)] ?? 30;
        setRetryIn(wait);
        setState('error');
        timer = setTimeout(poll, wait * 1_000);
      }
    };
    // Starting, or coming back: fetch once at once.
    timer = setTimeout(poll, 0);
    return () => clearTimeout(timer);
  }, [stopped]);

  return (
    <PageHeader
      title="Realtime"
      description={`Who is on ${site} right now. Updates every 5 seconds.`}
      actions={
        <>
          <LiveIndicator
            state={state}
            updatedAt={updatedAt}
            retryIn={retryIn}
            strings={{
              announcePaused: 'Realtime paused.',
              announceResumed: 'Realtime updating again.',
              announceError: "Realtime can't update. Retrying in {seconds} seconds.",
              announceErrorOne: "Realtime can't update. Retrying in {seconds} second.",
            }}
          />
          <Button
            variant="outline"
            size="sm"
            icon={state === 'paused' ? 'play' : 'pause'}
            onClick={() => setState((current) => (current === 'paused' ? 'updating' : 'paused'))}
          >
            {state === 'paused' ? 'Resume updates' : 'Pause updates'}
          </Button>
        </>
      }
    />
  );
}
