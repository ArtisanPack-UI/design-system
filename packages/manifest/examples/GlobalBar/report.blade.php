{{-- The component's state is $report: site, range, tz, cmp, f and view.* in the query string (#[Url]). --}}
<x-artisanpack-global-bar
	wire:model.live="report"
	:dimensions="$dimensions"
	:today="$today"
	:time-zone-label="__( ':zone · UTC:offset', [ 'zone' => $timeZone, 'offset' => $offset ] )"
	x-on:value-change="$dispatch( 'report-updated' )"
>
	<x-slot:site>
		<x-artisanpack-combobox
			wire:model.live="report.site"
			:label="__( 'Site' )"
			:options="$sites"
			size="sm"
		/>
	</x-slot:site>
</x-artisanpack-global-bar>
