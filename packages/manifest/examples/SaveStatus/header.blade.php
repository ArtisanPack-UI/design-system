{{-- Livewire sends one render per request, so the page shows "Saving…" itself while it waits; save() then sets $saveStatus to saved (with $savedAt = now()) or error, and the re-render replaces it. --}}
<div x-data x-on:input.debounce.1000ms="Alpine.$data( document.getElementById( 'note-save-status' ) ).set( 'saving' )">
	<x-artisanpack-page-header :title="$note->title">
		<x-slot:meta>
			<x-artisanpack-save-status id="note-save-status" :status="$saveStatus" :saved-at="$savedAt" />
		</x-slot:meta>
	</x-artisanpack-page-header>

	<x-artisanpack-markdown wire:model.live.debounce.1000ms="body" mode="write" />
</div>
