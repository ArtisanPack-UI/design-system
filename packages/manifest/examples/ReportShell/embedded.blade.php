{{-- Inside the host admin's layout: the host owns the sidebar, the main landmark and the page surface. --}}
<x-artisanpack-report-shell :pages="$pages" :label="__( 'Analytics reports' )" embedded>
	<x-slot:page-header>
		<x-artisanpack-page-header :title="__( 'Analytics' )" :description="__( 'Overview of acme.com for the selected period.' )" />
	</x-slot:page-header>
	<x-slot:global-bar>
		<x-artisanpack-global-bar wire:model.live="report" :dimensions="$dimensions" />
	</x-slot:global-bar>

	{{ $slot }}
</x-artisanpack-report-shell>
