import { Markdown, PageHeader, SaveStatus } from '@artisanpack-ui/react';
import { useEffect, useState } from 'react';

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

  useEffect(() => {
    if (body === note.body) return;
    const timer = setTimeout(async () => {
      setStatus('saving');
      try {
        await save(body);
        setSavedAt(new Date());
        setStatus('saved');
      } catch {
        setStatus('error');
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
