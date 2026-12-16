{{-- Needs livewire-ui-components with ChartGeometry 1.1 (livewire-ui-components#173); earlier 3.0 releases draw a plain chart. --}}
{{-- Each slice filters the page: the app adds the filter chip and re-renders with selected. --}}
{{-- Filter by a stable key, never the translated label: mark-select's value is the display text. --}}
{{-- The key comes from the browser: check it against the allowed options before filtering. --}}
@php
	$devices = [ 'desktop' => __( 'Desktop' ), 'mobile' => __( 'Mobile' ), 'tablet' => __( 'Tablet' ) ];
@endphp
<x-artisanpack-chart
	type="donut"
	:title="__( 'Devices' )"
	:labels="array_values( $devices )"
	:series="$sessionsByDevice"
	:dimension="__( 'Device' )"
	:selected="array_keys( array_intersect( array_keys( $devices ), $filters['device'] ?? [] ) )"
	:strings="[ 'selectHint' => __( 'Press Enter to filter by :dimension.', [ 'dimension' => '{dimension}' ] ) ]"
	patterns
	x-on:mark-select="$wire.toggleFilter( 'device', {{ \Illuminate\Support\Js::from( array_keys( $devices ) ) }}[ $event.detail.index ] )"
/>
