{{-- The same funnel per device, lined up by step; a header filters the page. --}}
{{-- Filter by a stable key, never the translated label: group-select's name is the display text. --}}
<x-artisanpack-funnel-chart
	:title="__( 'Funnel by device' )"
	:steps="[
		[ 'label' => __( 'Viewed pricing' ), 'value' => 4820 ],
		[ 'label' => __( 'Started signup' ), 'value' => 1930 ],
		[ 'label' => __( 'Verified email' ), 'value' => 1210 ],
		[ 'label' => __( 'Signup' ), 'value' => 604 ],
	]"
	:groups="[
		[ 'name' => __( 'Desktop' ), 'values' => [ 2650, 1190, 790, 430 ] ],
		[ 'name' => __( 'Mobile' ), 'values' => [ 1960, 660, 370, 150 ] ],
		[ 'name' => __( 'Tablet' ), 'values' => [ 210, 80, 50, 24 ] ],
	]"
	x-on:group-select="$wire.filterBy( 'device', [ 'desktop', 'mobile', 'tablet' ][ $event.detail.index ] )"
/>
