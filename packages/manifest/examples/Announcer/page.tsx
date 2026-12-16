import { announceFrom } from '@artisanpack-ui/behavior';
import { Announcer, Button } from '@artisanpack-ui/react';

export default function PageExample() {
  return (
    <>
      {/* Once per page. */}
      <Announcer />

      <Button onClick={(event) => announceFrom(event.currentTarget, 'Link to this view copied.')}>
        Copy link
      </Button>
    </>
  );
}
