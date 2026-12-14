{{-- Livewire can't re-render while offline, so the page tells the status itself; the next save after reconnecting re-renders it. --}}
<x-artisanpack-save-status
	size="sm"
	:status="$saveStatus"
	:saved-at="$savedAt"
	x-on:offline.window="set( 'offline' )"
	x-on:online.window="$wire.save()"
/>
