{{--
	$conditions is an array of [ 'id', 'property', 'operator', 'value' ]; $properties comes from the
	event registry. Validate both on save: only registered properties and their operators.
--}}
<x-artisanpack-condition-builder
	wire:model="conditions"
	:properties="$properties"
	:max="5"
	:label="__( 'Conditions (optional)' )"
	:hint="__( 'Only properties the event registry marks as filterable.' )"
/>
