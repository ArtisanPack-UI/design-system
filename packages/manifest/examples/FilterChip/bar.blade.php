<div class="flex flex-wrap gap-2">
	<x-artisanpack-filter-chip :label="__( 'Label' )" icon="tag" :value="$labels" x-on:clear="$wire.set( 'labels', [] )">
		<x-artisanpack-checkbox-group
			wire:model.live="labels"
			:label="__( 'Label' )"
			:options="[
				[ 'value' => 'Bug', 'label' => __( 'Bug' ) ],
				[ 'value' => 'Docs', 'label' => __( 'Docs' ) ],
				[ 'value' => 'Feature', 'label' => __( 'Feature' ) ],
			]"
		/>
	</x-artisanpack-filter-chip>

	<x-artisanpack-filter-chip :label="__( 'Milestone' )" icon="milestone" :value="$milestone" x-on:clear="$wire.set( 'milestone', null )">
		<x-artisanpack-radio-group
			wire:model.live="milestone"
			:label="__( 'Milestone' )"
			:options="[
				[ 'value' => 'v1.1', 'label' => 'v1.1' ],
				[ 'value' => 'v2.0', 'label' => 'v2.0' ],
			]"
		/>
	</x-artisanpack-filter-chip>
</div>
