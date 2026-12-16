{{-- Needs livewire-ui-components with ChartGeometry 1.1 (livewire-ui-components#173); earlier 3.0 releases draw a plain chart. --}}
{{-- A row per weekday, a column per hour: $byWeekday is [ [ 'name' => 'Mon', 'data' => [ 24 values ] ], … ]. --}}
<x-artisanpack-chart
	type="heatmap"
	:title="__( 'When visitors arrive' )"
	:description="__( 'Visitors per hour, site time' )"
	:labels="range( 0, 23 )"
	:series="$byWeekday"
	:strings="[ 'fewer' => __( 'Fewer' ), 'more' => __( 'More' ) ]"
	tabular
/>
