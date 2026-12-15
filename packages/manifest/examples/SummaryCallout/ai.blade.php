<x-artisanpack-card>
	<x-artisanpack-summary-callout variant="ai" :state="$summary ? 'ready' : 'writing'" wire:model="explainOpen">
		{{-- $summary is the AI's sentence as segments, [ [ 'text' => '…', 'mark' => true ], … ]: AI output is untrusted, so each is escaped and the marks are ours. --}}
		@foreach ( $summary ?? [] as $segment )
			@if ( $segment['mark'] ?? false )
				<mark>{{ $segment['text'] }}</mark>
			@else
				{{ $segment['text'] }}
			@endif
		@endforeach

		<x-slot:caption>
			{{ __( 'Written by AI from this report\'s totals. No visitor-level data is sent.' ) }}
		</x-slot:caption>

		<x-slot:explain>
			<ul>
				@foreach ( $figures as $figure )
					<li>{{ $figure }}</li>
				@endforeach
			</ul>
			<x-artisanpack-text size="sm" tone="muted">
				{{ __( 'The numbers come from this report, not from the AI.' ) }}
			</x-artisanpack-text>
			<div class="flex gap-2">
				<x-artisanpack-clipboard :value="collect( $summary ?? [] )->pluck( 'text' )->implode( '' )" size="xs" :label="__( 'Copy summary' )" />
				<x-artisanpack-button size="xs" variant="ghost" color="neutral" wire:click="usePlainSummary">
					{{ __( 'Use the plain summary' ) }}
				</x-artisanpack-button>
			</div>
		</x-slot:explain>
	</x-artisanpack-summary-callout>
</x-artisanpack-card>
