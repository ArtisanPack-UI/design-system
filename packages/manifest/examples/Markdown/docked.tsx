import { Markdown } from '@artisanpack-ui/react';
import { useState } from 'react';

export default function DockedExample({ initial }: { initial: string }) {
  const [notes, setNotes] = useState(initial);

  return (
    <Markdown
      source={notes}
      onSourceChange={setNotes}
      mode="write"
      renderToolbar={(toolbar) => <div className="notes-keyboard-dock">{toolbar}</div>}
    />
  );
}
