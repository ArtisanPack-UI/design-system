{{-- $layout is stored per user; $widgets are sorted by it (row, then column). --}}
<div class="flex flex-col gap-4">
	<div class="flex justify-end">
		<x-artisanpack-button wire:click="$toggle( 'editing' )" :variant="$editing ? 'solid' : 'outline'">
			{{ $editing ? __( 'Done' ) : __( 'Edit dashboard' ) }}
		</x-artisanpack-button>
	</div>

	<x-artisanpack-dashboard-grid wire:model.live="layout" :editing="$editing" :label="__( 'Store overview' )" wire:remove="removeWidget( $event.detail.id )">
		@foreach ( $widgets as $widget )
			<x-artisanpack-dashboard-widget wire:key="widget-{{ $widget['id'] }}" :widget-id="$widget['id']" :title="$widget['title']" :description="$widget['description']">
				<x-slot:actions>
					<x-artisanpack-dropdown-menu :label="__( 'More' )" align="end">
						<x-artisanpack-dropdown-menu-item value="open" wire:click="openReport( {{ \Illuminate\Support\Js::from( $widget['id'] ) }} )">{{ __( 'Open report' ) }}</x-artisanpack-dropdown-menu-item>
					</x-artisanpack-dropdown-menu>
				</x-slot:actions>

				<x-artisanpack-stat :value="$widget['value']" :change="$widget['change']" />
			</x-artisanpack-dashboard-widget>
		@endforeach
	</x-artisanpack-dashboard-grid>
</div>
