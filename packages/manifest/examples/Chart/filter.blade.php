{{-- Each slice filters the page: the app adds the filter chip and re-renders with selected. --}}
{{-- The value comes from the page's data: check it against the allowed options before filtering. --}}
<x-artisanpack-chart
	type="donut"
	:title="__( 'Devices' )"
	:labels="[ __( 'Desktop' ), __( 'Mobile' ), __( 'Tablet' ) ]"
	:series="$sessionsByDevice"
	:dimension="__( 'Device' )"
	:selected="$filters['device'] ?? []"
	:strings="[ 'selectHint' => __( 'Press Enter to filter by :dimension.', [ 'dimension' => '{dimension}' ] ) ]"
	patterns
	x-on:mark-select="$wire.toggleFilter( $event.detail.dimension, $event.detail.value )"
/>
