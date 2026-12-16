import { renderEmailHtml, renderEmailText, type EmailDocument } from '@artisanpack-ui/behavior';
import { Email } from '@artisanpack-ui/react';

const overview = 'https://acme.com/analytics?site=acme-com&range=2026-12-07..2026-12-13';

const digest: EmailDocument = {
  subject: 'acme.com this week: sessions up 12.4%',
  preheader: 'Sessions up 12.4%, mostly from organic search. 312 conversions.',
  brand: 'ArtisanPack Analytics',
  title: 'Weekly digest · acme.com',
  subtitle: '7–13 Dec 2026 · compared with 30 Nov – 6 Dec',
  blocks: [
    {
      type: 'stats',
      items: [
        {
          label: 'Sessions',
          value: '6,240',
          href: overview,
          change: { direction: 'up', text: '+12.4%' },
        },
        {
          label: 'Page views',
          value: '13,480',
          href: overview,
          change: { direction: 'up', text: '+9.1%' },
        },
        {
          label: 'Conversions',
          value: '312',
          href: overview,
          change: { direction: 'up', text: '+18.2%' },
        },
        {
          label: 'Engaged-session rate',
          value: '59.1%',
          href: overview,
          change: { direction: 'up', text: '+0.8 pp' },
        },
      ],
    },
    {
      type: 'summary',
      ai: true,
      text: 'Sessions rose 12.4% on the week before, mostly from organic search, which brought 410 more.',
      note: "Written by AI from this report's totals.",
      link: { label: 'See the figures', href: `${overview}&explain=summary` },
    },
    {
      type: 'rows',
      heading: 'Goals',
      rows: [
        {
          label: 'Signup',
          value: '151',
          href: overview,
          change: { direction: 'up', text: '+20%' },
        },
        {
          label: 'Contact form',
          value: '24',
          href: overview,
          change: { direction: 'down', text: '−4%' },
        },
      ],
    },
    { type: 'button', label: 'Open Overview for 7–13 Dec', href: overview },
  ],
  footer: {
    reason: 'You get this because you subscribed to the weekly digest for acme.com on 2 Oct 2026.',
    links: [
      { label: 'Manage digests', href: 'https://acme.com/analytics/digests' },
      { label: 'Unsubscribe', href: 'https://acme.com/analytics/digests/unsubscribe?t=…' },
    ],
    sender: 'Sent by ArtisanPack Analytics on acme.com for Acme Inc.',
  },
};

/**
 * Both parts, on the server, for the mail transport. renderEmailHtml writes the
 * whole document, with the doctype and the dark-mode head React can't emit.
 */
export function digestParts() {
  return {
    html: renderEmailHtml(digest),
    text: renderEmailText(digest),
  };
}

/** The in-app preview. */
export default function DigestPreview() {
  return <Email {...digest} />;
}
