<x-artisanpack-card>
	<x-artisanpack-settings-section :title="__( 'Paths and your own traffic' )" :description="__( 'Left out before anything is stored.' )" changed>
		<x-artisanpack-toggle wire:model.live="skipTeam" :label="__( 'Don\'t count signed-in users who can manage settings' )" />
		<x-artisanpack-toggle wire:model.live="skipStaging" :label="__( 'Don\'t count local and staging environments' )" />
	</x-artisanpack-settings-section>

	<x-artisanpack-settings-section :title="__( 'Bot detection' )" :description="__( 'Scoring and the threshold.' )">
		<x-artisanpack-toggle wire:model.live="detectBots" :label="__( 'Detect bots' )" />
	</x-artisanpack-settings-section>
</x-artisanpack-card>
