import { SaveStatus } from '@artisanpack-ui/react';

export default function StatesExample() {
  return (
    <>
      <SaveStatus />
      <SaveStatus status="saving" />
      <SaveStatus status="saved" savedAt={new Date(Date.now() - 2 * 60_000)} />
      <SaveStatus status="offline" queued={3} />
      <SaveStatus status="error" />
      <SaveStatus status="conflict" />
    </>
  );
}
