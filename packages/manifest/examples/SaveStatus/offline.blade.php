{{--
	Livewire can't re-render while offline, so the page tells the status itself. $pendingCount is the component's
	count of unsaved changes (a public property), read on the client when the connection drops. After reconnecting
	the page shows saving while the save runs, and the save's re-render replaces it.
--}}
<x-artisanpack-save-status
	size="sm"
	:status="$saveStatus"
	:saved-at="$savedAt"
	x-on:offline.window="set( 'offline', { queued: $wire.pendingCount ?? 0 } )"
	x-on:online.window="set( 'saving' ); $wire.save()"
/>
