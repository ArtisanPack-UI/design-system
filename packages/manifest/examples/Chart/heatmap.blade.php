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
