{{-- resources/views/mail/digest.blade.php, sent by a mailable with a text view of the same data. --}}
<x-artisanpack-email
	:subject="__( ':site this week: sessions up :change', [ 'site' => 'acme.com', 'change' => '12.4%' ] )"
	:preheader="__( 'Sessions up 12.4%, mostly from organic search. 312 conversions.' )"
	:brand="__( 'ArtisanPack Analytics' )"
	:title="__( 'Weekly digest · :site', [ 'site' => 'acme.com' ] )"
	:subtitle="__( '7–13 Dec 2026 · compared with 30 Nov – 6 Dec' )"
	:blocks="[
		[
			'type'  => 'stats',
			'items' => [
				[ 'label' => __( 'Sessions' ), 'value' => '6,240', 'href' => $overviewUrl, 'change' => [ 'direction' => 'up', 'text' => '+12.4%' ] ],
				[ 'label' => __( 'Page views' ), 'value' => '13,480', 'href' => $overviewUrl, 'change' => [ 'direction' => 'up', 'text' => '+9.1%' ] ],
				[ 'label' => __( 'Conversions' ), 'value' => '312', 'href' => $overviewUrl, 'change' => [ 'direction' => 'up', 'text' => '+18.2%' ] ],
				[ 'label' => __( 'Engaged-session rate' ), 'value' => '59.1%', 'href' => $overviewUrl, 'change' => [ 'direction' => 'up', 'text' => '+0.8 pp' ] ],
			],
		],
		[
			'type' => 'summary',
			'ai'   => true,
			'text' => $summary,
			'note' => __( 'Written by AI from this report\'s totals.' ),
			'link' => [ 'label' => __( 'See the figures' ), 'href' => $explainUrl ],
		],
		[
			'type' => 'rows',
			'heading' => __( 'Goals' ),
			'rows' => [
				[ 'label' => __( 'Signup' ), 'value' => '151', 'href' => $goalUrl, 'change' => [ 'direction' => 'up', 'text' => '+20%' ] ],
				[ 'label' => __( 'Contact form' ), 'value' => '24', 'href' => $goalUrl, 'change' => [ 'direction' => 'down', 'text' => '−4%' ] ],
			],
		],
		[ 'type' => 'button', 'label' => __( 'Open Overview for :range', [ 'range' => '7–13 Dec' ] ), 'href' => $overviewUrl ],
	]"
	:footer="[
		'reason' => __( 'You get this because you subscribed to the weekly digest for :site on :date.', [ 'site' => 'acme.com', 'date' => '2 Oct 2026' ] ),
		'links'  => [
			[ 'label' => __( 'Manage digests' ), 'href' => $manageUrl ],
			[ 'label' => __( 'Unsubscribe' ), 'href' => $unsubscribeUrl ],
		],
		'sender' => __( 'Sent by ArtisanPack Analytics on :site for :owner.', [ 'site' => 'acme.com', 'owner' => 'Acme Inc.' ] ),
	]"
/>
