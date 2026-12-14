<div class="note-layout">
	<x-artisanpack-outline target="#note-body" layout="collapsible" :max-level="4" />

	<div id="note-body">
		<x-artisanpack-markdown wire:model.live.debounce.500ms="body" mode="split" />
	</div>
</div>
