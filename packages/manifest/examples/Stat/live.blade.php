<div wire:poll.15s>
	<x-artisanpack-stat :label="__( 'Visitors right now' )" :value="\Illuminate\Support\Number::format( $visitorsNow, locale: app()->getLocale() )" live bare />
</div>
