{{--
	The Livewire component polls and sends only the events since its cursor:
	$this->dispatch( 'event-log-push', entries: $this->newEvents(), id: 'live-events' );
	Each entry is [ 'id', 'time', 'type', 'label', 'pluralLabel', 'target', 'meta', 'icon' ], with labels from __().
--}}
<div wire:poll.5s="refresh">
	<x-artisanpack-event-log
		id="live-events"
		:entries="$initialEvents"
		:locale="app()->getLocale()"
		:time-zone="$site->timezone"
		wire:model="paused"
	/>
</div>
