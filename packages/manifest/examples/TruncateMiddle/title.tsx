import { TruncateMiddle } from '@artisanpack-ui/react';

export default function TitleExample() {
  return (
    <div style={{ inlineSize: 260 }}>
      <TruncateMiddle
        kind="text"
        end={20}
        value="How we measure engaged time without cookies, and why it matters"
      />
    </div>
  );
}
