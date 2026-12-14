<x-artisanpack-markdown wire:model.live.debounce.500ms="notes" mode="write">
	@scope( 'toolbar', $toolbar )
		<div class="notes-keyboard-dock">{{ $toolbar }}</div>
	@endscope
</x-artisanpack-markdown>
