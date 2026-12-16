{{--
	$pages is the registry: the app's pages plus those packages register, such as
	[ 'id' => 'forms', 'label' => __( 'Forms' ), 'href' => route( 'analytics.forms' ), 'icon' => 'file-text', 'group' => 'reports', 'package' => 'artisanpack-ui/forms' ].
	current defaults to the request's path, so the page only passes it to highlight a different one.
--}}
<x-artisanpack-report-shell
	:pages="$pages"
	:groups="[ [ 'id' => 'reports', 'label' => __( 'Reports' ) ] ]"
	:label="__( 'Analytics' )"
	:state="$state"
	collapsible
>
	<x-slot:brand>{{ __( 'Analytics' ) }}</x-slot:brand>
	<x-slot:global-bar>
		<x-artisanpack-global-bar wire:model.live="report" :dimensions="$dimensions" />
	</x-slot:global-bar>
	<x-slot:page-header>
		<x-artisanpack-page-header :title="__( 'Overview' )" :description="__( 'How visitors found and used acme.com in the selected period.' )" />
	</x-slot:page-header>
	<x-slot:mobile-actions>
		<x-artisanpack-button variant="outline" size="sm">acme.com</x-artisanpack-button>
	</x-slot:mobile-actions>

	{{ $slot }}
</x-artisanpack-report-shell>
