{{-- In a Livewire component: $changes lists what's unsaved; errors come from $errors; save() and discard() act on the section. --}}
<x-artisanpack-settings-layout
	:sections="$sections"
	current="tracked"
	:title="__( 'What gets tracked' )"
	:description="__( 'Auto-events, query parameters, excluded paths, bots and your own traffic. Applies to :site.', [ 'site' => $site->domain ] )"
	:changes="$changes"
>
	<x-artisanpack-card>
		<x-artisanpack-settings-section
			:title="__( 'Built-in events' )"
			:description="__( 'On by default. Each can be turned off for this site.' )"
			:changed="$this->isChanged( 'events' )"
		>
			<x-artisanpack-toggle wire:model.live="events.scroll" :label="__( 'Scroll depth' )" :hint="__( '25, 50, 75 and 90% of each page view.' )" />
			<x-artisanpack-toggle wire:model.live="events.video" :label="__( 'Video' )" :hint="__( 'Plays and progress for embedded videos.' )" />
		</x-artisanpack-settings-section>

		<x-artisanpack-settings-section
			:title="__( 'Query parameters to keep' )"
			:description="__( 'One list for pages, outbound links and downloads.' )"
			:changed="$this->isChanged( 'parameters' )"
		>
			<x-artisanpack-tags wire:model.live="parameters" :label="__( 'Parameters' )" />
		</x-artisanpack-settings-section>
	</x-artisanpack-card>
</x-artisanpack-settings-layout>
