import { Table, TruncateMiddle } from '@artisanpack-ui/react';

const pages = [
  { path: '/', views: 18240 },
  { path: '/blog/2026/11/how-we-measure-engaged-time-without-cookies', views: 1490 },
  { path: '/blog/cookieless-tracking-explained', views: 2140 },
];

export default function TableExample() {
  return (
    <Table
      headers={[
        { key: 'path', label: 'Page' },
        { key: 'views', label: 'Views', numeric: true },
      ]}
      rows={pages}
      cell={{
        path: (page: (typeof pages)[number]) => (
          <a href={`/analytics/pages?path=${encodeURIComponent(page.path)}`}>
            <TruncateMiddle value={page.path} />
          </a>
        ),
      }}
    />
  );
}
