<x-artisanpack-chart
	type="line"
	:title="__( 'Visitors, this period vs previous' )"
	:labels="$days"
	:series="[
		[ 'name' => __( '17 Nov – 14 Dec' ), 'data' => $visitors ],
		[ 'name' => __( '20 Oct – 16 Nov' ), 'data' => $previousVisitors, 'comparison' => true, 'labels' => $previousDays ],
	]"
	:strings="[ 'change' => __( 'Change' ), 'new' => __( 'New' ), 'position' => __( 'Day :position of :count', [ 'position' => '{position}', 'count' => '{count}' ] ) ]"
	tabular
/>
