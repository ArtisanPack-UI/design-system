import { Card, SummaryCallout } from '@artisanpack-ui/react';

export default function PlainExample() {
  return (
    <Card>
      <SummaryCallout caption="Summary from the numbers below">
        Sessions up <mark>9.8%</mark> on the previous 28 days (24,615), mostly from{' '}
        <mark>Organic search</mark> (+1,430).
      </SummaryCallout>
    </Card>
  );
}
