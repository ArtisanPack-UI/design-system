{{-- Needs livewire-ui-components with ChartGeometry 1.1 (livewire-ui-components#173); earlier 3.0 releases draw a plain chart. --}}
{{-- Buckets are ordinary categories: the app bins the scores, so the table view agrees. --}}
<x-artisanpack-chart
	type="bar"
	:title="__( 'Score distribution' )"
	:description="__( 'Sessions by bot score. 70 or more is a bot.' )"
	:labels="[ '0–9', '10–19', '20–29', '30–39', '40–49', '50–59', '60–69', '70–79', '80–89', '90–99' ]"
	:series="[ [ 'name' => __( 'Sessions' ), 'data' => $sessionsByScore ] ]"
	:threshold="[
		'at' => '70–79',
		'label' => __( 'Threshold :score', [ 'score' => 70 ] ),
		'below' => __( 'Counted as human' ),
		'above' => __( 'Counted as bot' ),
	]"
	:band="[ 'start' => '60–69', 'label' => __( 'Borderline :from–:to', [ 'from' => 60, 'to' => 69 ] ) ]"
	patterns
	tabular
/>
