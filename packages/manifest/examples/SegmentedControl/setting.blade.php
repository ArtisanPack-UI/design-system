<x-artisanpack-segmented-control
	wire:model.live="visibility"
	name="visibility"
	:label="__( 'Show on dashboard' )"
	:hint="__( 'Pinned widgets stay at the top.' )"
	:options="[
		[ 'value' => 'pinned', 'label' => __( 'Pinned' ) ],
		[ 'value' => 'daily', 'label' => __( 'Daily' ) ],
		[ 'value' => 'none', 'label' => __( 'None' ) ],
	]"
/>
