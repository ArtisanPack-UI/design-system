<div class="grid grid-cols-3 gap-4">
	<x-artisanpack-widget-frame :title="__( 'Visitors' )" size="compact" state="loading">
		<x-slot:loading-state>
			<x-artisanpack-skeleton shape="text" style="inline-size: 40%" />
			<x-artisanpack-skeleton style="block-size: 32px; inline-size: 60%" />
		</x-slot:loading-state>
	</x-artisanpack-widget-frame>

	<x-artisanpack-widget-frame :title="__( 'Pageviews' )" size="compact" state="refreshing">
		<x-artisanpack-stat :label="__( 'Pageviews' )" value="41,208" />
	</x-artisanpack-widget-frame>

	<x-artisanpack-widget-frame :title="__( 'Visitors today' )" size="compact" state="stale">
		<x-artisanpack-stat :label="__( 'Visitors today' )" value="1,204" />
		<x-slot:footer>{{ __( 'Last hour still counting · 2 min ago' ) }}</x-slot:footer>
	</x-artisanpack-widget-frame>

	<x-artisanpack-widget-frame :title="__( 'Goals' )" state="empty" :empty-text="__( 'No goal completions in this period.' )" />

	<x-artisanpack-widget-frame :title="__( 'Top sources' )" state="error" :error="__( 'Couldn\'t load top sources.' )">
		<x-slot:error-state>
			<x-artisanpack-alert color="error" :title="__( 'Couldn\'t load top sources.' )">
				<x-slot:actions>
					<x-artisanpack-button size="sm" variant="outline" wire:click="$refresh">{{ __( 'Try again' ) }}</x-artisanpack-button>
				</x-slot:actions>
			</x-artisanpack-alert>
		</x-slot:error-state>
	</x-artisanpack-widget-frame>
</div>
