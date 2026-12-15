<div wire:poll.15s>
	<x-artisanpack-stat :label="__( 'Visitors right now' )" :value="number_format( $visitorsNow )" live bare />
</div>
