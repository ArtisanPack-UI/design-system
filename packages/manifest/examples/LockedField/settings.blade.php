<div class="grid gap-4">
	<x-artisanpack-locked-field
		:label="__( 'Tenant resolver' )"
		:value="__( 'Domain' )"
		file="config/analytics.php"
		source="analytics.tenancy.resolver"
	/>

	<x-artisanpack-locked-field
		:label="__( 'Keep raw events for' )"
		:value="trans_choice( ':count month|:count months', 13, [ 'count' => 13 ] )"
		source="analytics.retention.events"
	/>

	<x-artisanpack-locked-field :label="__( 'Global Privacy Control' )" :value="__( 'Always honored' )" :badge="false">
		<x-slot:reason>
			{{ __( 'Analytics always honors Global Privacy Control, so it can\'t be turned off.' ) }}
		</x-slot:reason>
	</x-artisanpack-locked-field>
</div>
