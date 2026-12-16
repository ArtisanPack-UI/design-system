{{-- US states take the built-in layout; other regions are laid out largest first. --}}
{{-- The value comes from the page's data: check it against the allowed options before filtering. --}}
<x-artisanpack-geo-map
	:title="__( 'Visitors by state' )"
	:data="[
		[ 'code' => 'US-CA', 'value' => 2140 ],
		[ 'code' => 'US-TX', 'value' => 1320 ],
		[ 'code' => 'US-NY', 'value' => 1190 ],
		[ 'code' => 'US-IL', 'value' => 610 ],
		[ 'code' => 'US-WA', 'value' => 540 ],
	]"
	:dimension="__( 'Region' )"
	x-on:tile-select="$wire.filterBy( 'region', $event.detail.code )"
/>

<x-artisanpack-geo-map
	:title="__( 'Visitors by German state' )"
	layout="rank"
	:data="[
		[ 'code' => 'DE-BE', 'value' => 812, 'label' => 'Berlin' ],
		[ 'code' => 'DE-BY', 'value' => 640, 'label' => 'Bayern' ],
		[ 'code' => 'DE-HH', 'value' => 310, 'label' => 'Hamburg' ],
	]"
/>
