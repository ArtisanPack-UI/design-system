import { Markdown, PageHeader, SaveStatus } from '@artisanpack-ui/react';
import { useEffect, useRef, useState } from 'react';

type Status = 'idle' | 'saving' | 'saved' | 'error';

export default function HeaderExample({
  note,
  save,
}: {
  note: { title: string; body: string };
  save: (body: string) => Promise<void>;
}) {
  const [body, setBody] = useState(note.body);
  const [status, setStatus] = useState<Status>('idle');
  const [savedAt, setSavedAt] = useState<Date>();
  // What storage holds, the latest save callback, and which save is current.
  const stored = useRef(note.body);
  const saveRef = useRef(save);
  saveRef.current = save;
  const generation = useRef(0);

  useEffect(() => {
    if (body === stored.current) return;
    const timer = setTimeout(async () => {
      const current = ++generation.current;
      setStatus('saving');
      try {
        await saveRef.current(body);
        if (current !== generation.current) return;
        stored.current = body;
        setSavedAt(new Date());
        setStatus('saved');
      } catch {
        if (current === generation.current) setStatus('error');
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [body]);

  return (
    <>
      <PageHeader title={note.title} meta={<SaveStatus status={status} savedAt={savedAt} />} />
      <Markdown source={body} onSourceChange={setBody} mode="write" />
    </>
  );
}
