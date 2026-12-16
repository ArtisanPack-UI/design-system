{{-- Needs livewire-ui-components with ChartGeometry 1.1 (livewire-ui-components#173); earlier 3.0 releases draw a plain chart. --}}
{{-- The markers are buttons: open the app's own Popover with the annotation's details. --}}
<x-artisanpack-chart
	type="area"
	:title="__( 'Visitors per day' )"
	:description="trans_choice( '17 Nov – 14 Dec 2026 · :count annotation|17 Nov – 14 Dec 2026 · :count annotations', count( $annotations ), [ 'count' => count( $annotations ) ] )"
	:labels="$days"
	:series="[ [ 'name' => __( 'Visitors' ), 'data' => $visitors ] ]"
	:annotations="$annotations"
	:gaps="[ [ 'start' => '27 Nov', 'end' => '28 Nov' ] ]"
	processing="14 Dec"
	:anomalies="$unusualDays"
	:expected="[ 'low' => $usualLow, 'high' => $usualHigh ]"
	x-on:annotation-select="$wire.openAnnotations( $event.detail.ids )"
	x-on:anomaly-select="$wire.explainDay( $event.detail.index )"
>
	<x-slot:actions>
		<x-artisanpack-button size="xs" variant="outline" color="neutral" wire:click="addAnnotation">{{ __( 'Add annotation' ) }}</x-artisanpack-button>
	</x-slot:actions>
</x-artisanpack-chart>
