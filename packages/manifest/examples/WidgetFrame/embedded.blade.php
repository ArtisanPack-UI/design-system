<x-artisanpack-widget-frame
	:title="__( 'Top pages' )"
	:heading-level="2"
	:scope="__( 'acme.com · Last 28 days vs previous 28' )"
	:report-href="route( 'analytics.pages', [ 'f' => 'country:is:US' ] )"
	:report-label="__( 'Open in Analytics' )"
	:filters="[ __( 'Country is United States' ) ]"
>
	<x-artisanpack-table :headers="$headers" :rows="$pages" :label="__( 'Top pages' )" />

	<x-slot:footer>
		{{ __( 'Click a page to open it in Analytics' ) }}
	</x-slot:footer>
</x-artisanpack-widget-frame>
