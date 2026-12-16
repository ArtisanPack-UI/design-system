{{--
	The Livewire component polls, and speaks only on a meaningful change:
	if ( abs( $now - $this->lastSaid ) >= max( 5, $this->lastSaid * 0.2 ) && $this->saidAt?->diffInSeconds() >= 60 ) {
		$this->dispatch( 'announce', message: __( ':count visitors on :site now, up from :before.', [ … ] ) );
	}
--}}
<div wire:poll.5s="refresh">
	<x-artisanpack-stat :label="__( 'Visitors right now' )" :value="$now" live />

	<x-artisanpack-button variant="ghost" size="sm" x-on:click="$dispatch( 'announce', { message: {{ \Illuminate\Support\Js::from( $summary ) }} } )">
		{{ __( 'Read summary' ) }}
	</x-artisanpack-button>
</div>
