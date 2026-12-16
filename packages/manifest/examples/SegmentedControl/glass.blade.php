{{-- $photo is an app-controlled URL; quote and escape it so it stays one CSS string. --}}
@php
	$photoCss = 'url("' . addcslashes( $photo, "\"\\\n\r" ) . '")';
@endphp
<div class="relative bg-cover" style="background-image: {{ $photoCss }}">
	<div class="absolute inset-0" style="background: var( --apui-backdrop-scrim )"></div>
	<x-artisanpack-navbar surface="glass-subtle" class="relative">
		<x-slot:brand>{{ __( 'Reports' ) }}</x-slot:brand>
		<x-slot:actions>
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
		</x-slot:actions>
	</x-artisanpack-navbar>
</div>
