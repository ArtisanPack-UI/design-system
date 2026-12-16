import { Markdown, Outline } from '@artisanpack-ui/react';
import { useRef, useState } from 'react';

export default function MarkdownExample({ initial }: { initial: string }) {
  const [body, setBody] = useState(initial);
  const note = useRef<HTMLDivElement>(null);

  return (
    <div className="note-layout">
      <Outline target={note} layout="collapsible" maxLevel={4} />
      <div ref={note}>
        <Markdown source={body} onSourceChange={setBody} mode="split" />
      </div>
    </div>
  );
}
