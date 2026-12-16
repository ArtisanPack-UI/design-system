<div class="grid gap-6">
	<div class="grid gap-1">
		<strong class="font-mono">{{ $user->key }}</strong>
		@cannot( 'viewUserLevelData', $site )
			<x-artisanpack-restricted-value>
				{{ __( 'Name and email need the ":ability" ability', [ 'ability' => __( 'View user-level data' ) ] ) }}
			</x-artisanpack-restricted-value>
		@endcannot
	</div>

	<div class="grid gap-3">
		@cannot( 'viewUserLevelData', $site )
			<x-artisanpack-restricted-value variant="notice">
				{{ __( 'Names and emails are hidden. Viewing them needs the ":ability" ability; a site owner can grant it.', [ 'ability' => __( 'View user-level data' ) ] ) }}
			</x-artisanpack-restricted-value>
		@endcannot
		<x-artisanpack-table :label="__( 'Users' )" :headers="$headers" :rows="$users" />
	</div>
</div>
