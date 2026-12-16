{{-- The table stays primary; the map pictures the same numbers and filters the page. --}}
{{-- The value comes from the page's data: check it against the allowed options before filtering. --}}
<x-artisanpack-geo-map
	:title="__( 'Visitors by country' )"
	:description="__( 'The table is the primary view; the map pictures the same numbers.' )"
	:data="[
		[ 'code' => 'US', 'value' => 8240 ],
		[ 'code' => 'DE', 'value' => 2592 ],
		[ 'code' => 'GB', 'value' => 1893 ],
		[ 'code' => 'CA', 'value' => 1509 ],
		[ 'code' => 'FR', 'value' => 864 ],
	]"
	:dimension="__( 'Country' )"
	:selected="$countryFilters"
	:locale="app()->getLocale()"
	x-on:tile-select="$wire.filterBy( 'country', $event.detail.code )"
/>
