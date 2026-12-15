{{-- $state is ready, loading, refreshing, stale, empty or error, set by the owning Livewire component. --}}
<x-artisanpack-report-shell :pages="$pages" :state="$state" :label="__( 'Analytics' )">
	<x-slot:global-bar>
		<x-artisanpack-global-bar wire:model.live="report" :dimensions="$dimensions" />
	</x-slot:global-bar>
	<x-slot:page-header>
		<x-artisanpack-page-header :title="__( 'Overview' )" />
	</x-slot:page-header>
	@if ( 'stale' === $state )
		<x-slot:notice>
			<x-artisanpack-alert color="info" :title="__( 'Still processing the last hour' )">
				{{ __( 'Numbers after 1:00 pm will rise by up to 10% as events finish processing.' ) }}
			</x-artisanpack-alert>
		</x-slot:notice>
	@endif
	<x-slot:empty-state>
		<x-artisanpack-empty-state :title="__( 'No visits in this range' )" />
	</x-slot:empty-state>
	<x-slot:error-state>
		<x-artisanpack-error-state :title="__( 'This report couldn’t load' )" />
	</x-slot:error-state>

	{{ $slot }}
</x-artisanpack-report-shell>
