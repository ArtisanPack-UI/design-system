<x-artisanpack-card>
	<x-artisanpack-summary-callout :caption="__( 'Summary from the numbers below' )">
		{!! __( ':metric up :change on the previous :days days (:value), mostly from :channel (:delta).', [
			'metric'  => e( __( 'Sessions' ) ),
			'change'  => '<mark>' . e( $change ) . '</mark>',
			'days'    => 28,
			'value'   => e( $value ),
			'channel' => '<mark>' . e( $channel ) . '</mark>',
			'delta'   => e( $delta ),
		] ) !!}
	</x-artisanpack-summary-callout>
</x-artisanpack-card>
