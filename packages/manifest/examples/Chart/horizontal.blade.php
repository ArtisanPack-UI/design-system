{{-- Needs livewire-ui-components with ChartGeometry 1.1 (livewire-ui-components#173); earlier 3.0 releases draw a plain chart. --}}
<x-artisanpack-chart
	type="bar"
	orientation="horizontal"
	:title="__( 'Top sources' )"
	:labels="$sources"
	:series="[
		[ 'name' => __( 'This period' ), 'data' => $visitors ],
		[ 'name' => __( 'Previous' ), 'data' => $previousVisitors, 'comparison' => true ],
	]"
	:limit="5"
	:strings="[ 'other' => __( 'Other (:count sources)', [ 'count' => '{count}' ] ) ]"
/>
