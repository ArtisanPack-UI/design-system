@php
	$sizes = [
		[ 'name' => 'tile', 'w' => 3, 'h' => 2, 'label' => __( 'Tile' ) ],
		[ 'name' => 'card', 'w' => 6, 'h' => 3, 'label' => __( 'Card' ) ],
		[ 'name' => 'wide', 'w' => 12, 'h' => 4, 'label' => __( 'Full width' ) ],
	];
@endphp

<x-artisanpack-dashboard-grid wire:model.live="layout" editing :columns="12" :sizes="$sizes" :label="__( 'Analytics' )">
	<x-artisanpack-dashboard-widget widget-id="sessions" :title="__( 'Sessions' )" :sizes="[ 'tile', 'card' ]">
		<x-artisanpack-stat value="18,930" />
	</x-artisanpack-dashboard-widget>
	<x-artisanpack-dashboard-widget widget-id="traffic" :title="__( 'Traffic' )" :description="__( 'Last 30 days' )" :sizes="[ 'card', 'wide' ]">
		<x-artisanpack-chart type="line" :title="__( 'Sessions per day' )" :labels="$days" :series="$sessions" />
	</x-artisanpack-dashboard-widget>
</x-artisanpack-dashboard-grid>
