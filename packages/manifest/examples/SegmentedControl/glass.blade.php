<div class="relative bg-cover" style="background-image: url( '{{ $photo }}' )">
	<div class="absolute inset-0" style="background: var( --apui-backdrop-scrim )"></div>
	<x-artisanpack-navbar surface="glass-subtle" class="relative">
		<span>{{ __( 'Reports' ) }}</span>
		<x-artisanpack-segmented-control
			wire:model.live="range"
			hide-label
			:label="__( 'Range' )"
			:options="[
				[ 'value' => '7d', 'label' => __( '7 days' ) ],
				[ 'value' => '28d', 'label' => __( '28 days' ) ],
				[ 'value' => '90d', 'label' => __( '90 days' ) ],
			]"
		/>
	</x-artisanpack-navbar>
</div>
