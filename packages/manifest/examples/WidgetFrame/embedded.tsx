import { Table, WidgetFrame } from '@artisanpack-ui/react';

const headers = [
  { key: 'page', label: 'Page' },
  { key: 'sessions', label: 'Sessions', numeric: true },
];

const pages = [
  { page: '/', sessions: '10,584' },
  { page: '/pricing', sessions: '5,281' },
  { page: '/docs/getting-started', sessions: '4,192' },
];

export default function EmbeddedExample() {
  return (
    <WidgetFrame
      title="Top pages"
      headingLevel={2}
      scope="acme.com · Last 28 days vs previous 28"
      reportHref="/admin/analytics/pages?f=country:is:US"
      reportLabel="Open in Analytics"
      filters={['Country is United States']}
      footer="Click a page to open it in Analytics"
    >
      <Table headers={headers} rows={pages} label="Top pages" />
    </WidgetFrame>
  );
}
