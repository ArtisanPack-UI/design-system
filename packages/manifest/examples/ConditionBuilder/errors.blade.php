{{--
	In the Livewire component, check every row against the registry before using it: conditions come from the browser.
	Key the messages by row id. Keep them out of $errors, which is Laravel's shared error bag.
	$this->conditionErrors = [];
	foreach ( $this->conditions as $row ) {
		$property = collect( $properties )->firstWhere( 'key', $row['property'] ?? null );
		if ( ! $property || ! ( $property['filterable'] ?? true ) ) {
			$this->conditionErrors[ $row['id'] ]['property'] = __( 'Choose a property.' );
			continue;
		}
		if ( ! in_array( $row['operator'] ?? null, $property['operators'] ?? [ 'is', 'is_not' ], true ) ) {
			$this->conditionErrors[ $row['id'] ]['operator'] = __( 'Choose a condition this property takes.' );
		}
		if ( '' === trim( (string) ( $row['value'] ?? '' ) ) ) {
			$this->conditionErrors[ $row['id'] ]['value'] = __( 'Enter a value.' );
		}
	}
--}}
<x-artisanpack-condition-builder
	wire:model="conditions"
	:properties="$properties"
	:errors="$conditionErrors"
	:error="$errors->first( 'conditions' )"
/>
