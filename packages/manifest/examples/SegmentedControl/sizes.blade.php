@php
	$densities = [
		[ 'value' => 'compact', 'label' => __( 'Compact' ), 'icon' => 'list' ],
		[ 'value' => 'default', 'label' => __( 'Default' ), 'icon' => 'layout-grid' ],
		[ 'value' => 'comfortable', 'label' => __( 'Comfortable' ), 'icon' => 'square' ],
	];
@endphp

<div class="grid gap-4">
	<x-artisanpack-segmented-control wire:model.live="density" size="sm" :label="__( 'Density' )" :options="$densities" />
	<x-artisanpack-segmented-control wire:model.live="density" :label="__( 'Density' )" :options="$densities" />
	<x-artisanpack-segmented-control wire:model.live="density" size="lg" :label="__( 'Density' )" :options="$densities" />
	<x-artisanpack-segmented-control wire:model.live="density" full-width :label="__( 'Density' )" :options="$densities" />
</div>
