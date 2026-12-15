{{-- Stepped bars for compact places, such as a widget, with up to four steps. --}}
<x-artisanpack-funnel-chart
	layout="bars"
	:title="__( 'Signup funnel' )"
	:steps="[
		[ 'label' => __( 'Viewed pricing' ), 'value' => 4820 ],
		[ 'label' => __( 'Started signup' ), 'value' => 1930 ],
		[ 'label' => __( 'Verified email' ), 'value' => 1210 ],
		[ 'label' => __( 'First report' ), 'value' => 604 ],
	]"
	tabular
/>
