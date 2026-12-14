<x-artisanpack-page-header :title="$customer->name" :description="$customer->email">
	<x-slot:meta>
		<x-artisanpack-badge color="success">{{ __( 'Active' ) }}</x-artisanpack-badge>
		{{ __( 'Customer since :date', [ 'date' => $customer->created_at->isoFormat( 'MMMM YYYY' ) ] ) }}
	</x-slot:meta>
	<x-slot:media>
		<x-artisanpack-avatar :initials="$customer->initials" :src="$customer->avatar_url" />
	</x-slot:media>
	<x-slot:actions>
		<x-artisanpack-button variant="outline" color="neutral" size="sm" leading-icon="mail">{{ __( 'Email' ) }}</x-artisanpack-button>
		<x-artisanpack-button size="sm" wire:click="edit">{{ __( 'Edit customer' ) }}</x-artisanpack-button>
	</x-slot:actions>
</x-artisanpack-page-header>
