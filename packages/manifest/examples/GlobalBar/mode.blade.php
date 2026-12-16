<x-artisanpack-global-bar
	wire:model.live="report"
	:dimensions="$dimensions"
	:mode="$botsIncluded ? [
		'label'       => __( 'Bots included.' ),
		'description' => trans_choice( ':count bot session is counted in every number on this page.|:count bot sessions are counted in every number on this page.', $botSessions, [ 'count' => number_format( $botSessions ) ] ),
		'action'      => __( 'Exclude bots' ),
		'icon'        => 'bot',
	] : null"
	wire:mode-exit="excludeBots"
/>
