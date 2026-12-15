<x-artisanpack-widget-frame :title="__( 'Recent events' )">
	<x-artisanpack-event-log
		id="live-events"
		:entries="$initialEvents"
		:strings="[
			'label' => __( 'Recent events, newest first' ),
			'pause' => __( 'Pause updates' ),
			'resume' => __( 'Resume' ),
		]"
	/>
</x-artisanpack-widget-frame>
