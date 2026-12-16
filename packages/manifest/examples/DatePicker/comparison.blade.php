<x-artisanpack-date-picker
	wire:model="range"
	mode="range"
	:label="__( 'Date range' )"
	:comparison="$comparison"
	selecting="comparison"
	match-length
	:comparison-label="__( 'comparison range' )"
	:hint="__( 'Pick the first day of the comparison. It is as long as the date range.' )"
	wire:comparison-change="$set( 'comparison', $event.detail.value )"
/>
