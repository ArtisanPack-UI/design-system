import { SaveStatus } from '@artisanpack-ui/react';
import { useSyncExternalStore } from 'react';

const subscribe = (callback: () => void) => {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
};

/** `pending` is the app's queue: it drains after reconnecting, and only then is the work saved. */
export default function OfflineExample({ pending, savedAt }: { pending: number; savedAt?: Date }) {
  const online = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );

  return (
    <SaveStatus
      size="sm"
      status={!online ? 'offline' : pending > 0 ? 'saving' : 'saved'}
      savedAt={savedAt}
      queued={pending}
    />
  );
}
