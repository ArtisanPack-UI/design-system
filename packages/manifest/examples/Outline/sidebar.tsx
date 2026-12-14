import { Outline } from '@artisanpack-ui/react';
import { useRef } from 'react';

// html must already be sanitized on the server; the outline only reads its headings.
export default function SidebarExample({ html }: { html: string }) {
  const article = useRef<HTMLElement>(null);

  return (
    <div className="help-layout">
      <article ref={article} dangerouslySetInnerHTML={{ __html: html }} />
      <aside className="help-layout__aside">
        <Outline target={article} offset={64} idPrefix="user-content-" />
      </aside>
    </div>
  );
}
