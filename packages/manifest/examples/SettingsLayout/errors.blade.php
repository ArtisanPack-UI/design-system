{{-- A failed save's validation errors, each linked to its field by the field's id, feed the summary and the save bar's count. --}}
<x-artisanpack-settings-layout
	:sections="$sections"
	current="forwarders"
	:title="__( 'Send data elsewhere' )"
	:changes="$changes"
	:errors="$errors->has( 'measurementId' ) ? [ [ 'field' => 'measurement-id', 'message' => $errors->first( 'measurementId' ) ] ] : []"
>
	<x-artisanpack-card>
		<x-artisanpack-settings-section :title="__( 'Google Analytics 4' )" :description="__( 'Forward page views and events as they arrive.' )" changed>
			<x-artisanpack-input
				id="measurement-id"
				wire:model.live.blur="measurementId"
				:label="__( 'Measurement ID' )"
				:error="$errors->first( 'measurementId' )"
			/>
		</x-artisanpack-settings-section>

		<x-artisanpack-settings-section :title="__( 'How long to keep data' )">
			<x-artisanpack-locked-field
				:label="__( 'Raw events' )"
				:value="trans_choice( ':count month|:count months', 24, [ 'count' => 24 ] )"
				file="config/analytics.php"
				source="analytics.retention.raw_events"
			/>
		</x-artisanpack-settings-section>
	</x-artisanpack-card>
</x-artisanpack-settings-layout>
