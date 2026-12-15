{{--
	In the Livewire component, validate against the registry and key messages by row id:
	$errors = validateConditions( $this->conditions, $properties ) (the PHP port), or your own rules.
--}}
<x-artisanpack-condition-builder
	wire:model="conditions"
	:properties="$properties"
	:errors="$conditionErrors"
	:error="$errors->first( 'conditions' )"
/>
