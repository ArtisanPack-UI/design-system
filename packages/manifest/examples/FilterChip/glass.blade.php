<div data-density="comfortable">
	<x-artisanpack-card surface="glass">
		<div class="flex flex-wrap gap-2">
			<x-artisanpack-filter-chip :label="__( 'Label' )" :value="$labels" x-on:clear="$wire.set( 'labels', [] )">
				<x-artisanpack-checkbox-group wire:model.live="labels" :label="__( 'Label' )" :options="$labelOptions" />
			</x-artisanpack-filter-chip>
			<x-artisanpack-filter-chip :label="__( 'Milestone' )" />
		</div>
	</x-artisanpack-card>
</div>
