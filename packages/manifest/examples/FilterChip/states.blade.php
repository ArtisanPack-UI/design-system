<div class="flex flex-wrap gap-2">
	<x-artisanpack-filter-chip :label="__( 'Assignee' )" />
	<x-artisanpack-filter-chip :label="__( 'Status' )" :value="[ __( 'Open' ) ]" />
	<x-artisanpack-filter-chip :label="__( 'Label' )" :value="[ __( 'Bug' ), __( 'Docs' ), __( 'Feature' ), __( 'Chore' ) ]" />
	<x-artisanpack-filter-chip :label="__( 'Sort' )" :value="[ __( 'Newest' ) ]" :clearable="false" />
	<x-artisanpack-filter-chip :label="__( 'Author' )" disabled />
	<x-artisanpack-filter-chip :label="__( 'Type' )" :value="[ __( 'Issue' ) ]" size="sm" />
</div>
