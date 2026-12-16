<x-artisanpack-dashboard-grid wire:model.live="layout" :label="__( 'Store overview' )">
	<x-artisanpack-dashboard-widget widget-id="revenue" :title="__( 'Revenue' )" loading />

	<x-artisanpack-dashboard-widget widget-id="goals" :title="__( 'Goals' )" empty>
		<x-slot:empty-state>
			<x-artisanpack-empty-state :title="__( 'No goals yet' )">
				<x-slot:actions>
					<x-artisanpack-button size="sm" wire:click="addGoal">{{ __( 'Add a goal' ) }}</x-artisanpack-button>
				</x-slot:actions>
			</x-artisanpack-empty-state>
		</x-slot:empty-state>
	</x-artisanpack-dashboard-widget>

	<x-artisanpack-dashboard-widget widget-id="orders" :title="__( 'Orders' )" :error="__( 'Couldn\'t load orders.' )">
		<x-slot:footer>
			<x-artisanpack-button size="sm" variant="ghost" wire:click="$refresh">{{ __( 'Try again' ) }}</x-artisanpack-button>
		</x-slot:footer>
	</x-artisanpack-dashboard-widget>
</x-artisanpack-dashboard-grid>
