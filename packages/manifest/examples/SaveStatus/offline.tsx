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

export default function OfflineExample({ pending, savedAt }: { pending: number; savedAt?: Date }) {
  const online = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );

  return (
    <SaveStatus
      size="sm"
      status={online ? 'saved' : 'offline'}
      savedAt={savedAt}
      queued={pending}
    />
  );
}
