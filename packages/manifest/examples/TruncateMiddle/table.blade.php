<x-artisanpack-table :headers="$headers" :rows="$pages">
	@scope('cell_path', $page)
		<a href="{{ route( 'analytics.pages.show', [ 'path' => $page->path ] ) }}">
			<x-artisanpack-truncate-middle :value="$page->path" />
		</a>
	@endscope
</x-artisanpack-table>
