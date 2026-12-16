{{--
	The owning Livewire component polls with wire:poll.5s="refresh" while $state is 'live'. refresh() loads the numbers and sets $updatedAt to now(),
	or on failure keeps the last good numbers and sets $state to 'error' and $retryIn to 10, then 20, then 30 seconds.
	Livewire can't see the tab hide, so the page tells the indicator itself; the poll stops with it.
--}}
<x-artisanpack-page-header :title="__( 'Realtime' )" :description="__( 'Who is on :site right now. Updates every 5 seconds.', [ 'site' => $site->domain ] )">
	<x-slot:actions>
		<x-artisanpack-live-indicator
			id="realtime-status"
			:state="$state"
			:updated-at="$updatedAt"
			:retry-in="$retryIn"
			:strings="[
				'announcePaused' => __( 'Realtime paused.' ),
				'announceResumed' => __( 'Realtime updating again.' ),
				'announceError' => __( 'Realtime can\'t update. Retrying in {seconds} seconds.' ),
				'announceErrorOne' => __( 'Realtime can\'t update. Retrying in {seconds} second.' ),
			]"
			x-on:visibilitychange.document="document.hidden ? set( 'hidden' ) : $wire.resume()"
		/>
		<x-artisanpack-button variant="outline" size="sm" :icon="$state === 'paused' ? 'play' : 'pause'" wire:click="togglePaused">
			{{ $state === 'paused' ? __( 'Resume updates' ) : __( 'Pause updates' ) }}
		</x-artisanpack-button>
	</x-slot:actions>
</x-artisanpack-page-header>
