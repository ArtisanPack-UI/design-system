{{-- $days comes from the PHP port of groupTimelineSessions( $sessions, locale, timeZone ). --}}
<x-artisanpack-timeline
	variant="sessions"
	:days="$days"
	:heading-level="3"
	:linked-label="__( 'Before sign-in · linked' )"
	:label="__( 'Sessions' )"
/>
