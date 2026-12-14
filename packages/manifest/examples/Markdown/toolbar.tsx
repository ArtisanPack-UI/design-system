import { Markdown } from '@artisanpack-ui/react';
import { useState } from 'react';

export default function ToolbarExample({ initial }: { initial: string }) {
  const [notes, setNotes] = useState(initial);

  return (
    <Markdown
      source={notes}
      onSourceChange={setNotes}
      mode="write"
      toolbar={['bold', 'italic', '|', 'bulletList', 'taskList', '|', 'link']}
      shortcuts={{ link: 'mod+shift+k', focusToolbar: 'alt+shift+f' }}
    />
  );
}
