import { Outline } from '@artisanpack-ui/react';

type Heading = { id: string; label: string; level: number };

export default function ItemsExample({ headings }: { headings: Heading[] }) {
  return <Outline items={headings} title="In this article" />;
}
