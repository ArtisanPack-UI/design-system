<x-artisanpack-live-indicator :updated-at="now()->subSeconds( 3 )" />
<x-artisanpack-live-indicator state="updating" />
<x-artisanpack-live-indicator state="paused" :updated-at="now()->subMinutes( 2 )" />
<x-artisanpack-live-indicator state="hidden" />
<x-artisanpack-live-indicator state="error" :updated-at="now()->subSeconds( 45 )" :retry-in="10" />
<x-artisanpack-live-indicator size="sm" :updated-at="now()->subSeconds( 3 )" />
