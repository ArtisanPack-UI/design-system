{{-- Each drop-off is a button: show where those people went instead. --}}
<x-artisanpack-funnel-chart
	:title="__( 'Steps and drop-off' )"
	:description="__( 'Visitors who reached each step within 7 days of step 1' )"
	:steps="[
		[ 'label' => __( 'Viewed pricing' ), 'value' => 4820, 'description' => __( 'Page view' ), 'time' => __( '4 min' ) ],
		[ 'label' => __( 'Started signup' ), 'value' => 1930, 'description' => __( 'Event' ), 'time' => __( '18 min' ), 'coverage' => '62%', 'coverageLabel' => __( 'Steps on different days count only for full-consent visitors (62% of traffic). Show details' ) ],
		[ 'label' => __( 'Verified email' ), 'value' => 1210, 'description' => __( 'Event' ), 'time' => __( '1 d 2 h' ) ],
		[ 'label' => __( 'Signup' ), 'value' => 604, 'description' => __( 'Event' ) ],
	]"
	:strings="[ 'value' => __( 'Visitors' ) ]"
	x-on:drop-off-select="$wire.showDropOff( $event.detail.index )"
	x-on:coverage-select="$wire.showCoverage()"
/>
