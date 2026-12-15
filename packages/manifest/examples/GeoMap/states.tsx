import { GeoMap } from '@artisanpack-ui/react';

export default function StatesExample() {
  return (
    <>
      <GeoMap title="Visitors by country" data={[]} state="unknown" />
      <GeoMap title="Visitors by region" layout="us" data={[]} state="unavailable" />
    </>
  );
}
