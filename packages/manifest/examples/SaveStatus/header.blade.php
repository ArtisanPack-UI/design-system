{{--
	The owning Livewire component saves: its updatedBody() hook persists $body, then sets $saveStatus to 'saved' and $savedAt to now(), or $saveStatus to 'error' when the save fails.
	Livewire sends one render per request, so the page shows "Saving…" itself while the request runs; the re-render replaces it.
--}}
<div x-data x-on:input.debounce.1000ms="Alpine.$data( document.getElementById( 'note-save-status' ) ).set( 'saving' )">
	<x-artisanpack-page-header :title="$note->title">
		<x-slot:meta>
			<x-artisanpack-save-status id="note-save-status" :status="$saveStatus" :saved-at="$savedAt" />
		</x-slot:meta>
	</x-artisanpack-page-header>

	<x-artisanpack-markdown wire:model.live.debounce.1000ms="body" mode="write" />
</div>
