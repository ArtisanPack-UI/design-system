{{--
	Once per page. The Livewire component speaks after it applies a filter:
	$this->dispatch( 'announce', message: __( 'Filter added: :filter. Report updating.', [ 'filter' => $label ] ) );
--}}
<x-artisanpack-announcer />

<x-artisanpack-button x-on:click="$dispatch( 'announce', { message: {{ \Illuminate\Support\Js::from( __( 'Link to this view copied.' ) ) }} } )">
	{{ __( 'Copy link' ) }}
</x-artisanpack-button>
