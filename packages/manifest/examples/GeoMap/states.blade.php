{{-- No location source yet: a grey map that says so, and one Unknown row in the table. --}}
<x-artisanpack-geo-map
	:title="__( 'Visitors by country' )"
	:data="[]"
	state="unknown"
/>

{{-- A source that only gives countries: the Region tab keeps its layout, so name it. --}}
<x-artisanpack-geo-map
	:title="__( 'Visitors by region' )"
	layout="us"
	:data="[]"
	state="unavailable"
/>
