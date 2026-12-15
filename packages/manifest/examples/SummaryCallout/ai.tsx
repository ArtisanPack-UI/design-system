import { Button, Card, Clipboard, SummaryCallout, Text } from '@artisanpack-ui/react';

const figures = [
  'Sessions: 24,615 against 22,418 in the previous 28 days (+9.8%).',
  'Organic search: +1,430 sessions, the largest change of any channel.',
  'Newsletter, 2–8 Dec: 3,224 sessions, from the annotation on the trend.',
];

export default function AiExample({ writing = false }: { writing?: boolean }) {
  return (
    <Card>
      <SummaryCallout
        variant="ai"
        state={writing ? 'writing' : 'ready'}
        caption="Written by AI from this report's totals. No visitor-level data is sent."
        explain={
          <>
            <ul>
              {figures.map((figure) => (
                <li key={figure}>{figure}</li>
              ))}
            </ul>
            <Text size="sm" tone="muted">
              The numbers come from this report, not from the AI.
            </Text>
            <div style={{ display: 'flex', gap: 8 }}>
              <Clipboard
                value="Sessions are up 10% on the previous 28 days."
                size="xs"
                label="Copy summary"
              />
              <Button size="xs" variant="ghost" color="neutral">
                Use the plain summary
              </Button>
            </div>
          </>
        }
      >
        Sessions are up <mark>10%</mark> on the previous 28 days, mostly from{' '}
        <mark>organic search</mark>.
      </SummaryCallout>
    </Card>
  );
}
