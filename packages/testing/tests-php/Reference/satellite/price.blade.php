{{-- The reference satellite Price (#144), rendered as <x-ecommerce-storefront::price>. --}}
@props( [ 'amount' => '', 'withTax' => false ] )
<span class="ec-price" data-scope="price" data-part="root"><span data-scope="price" data-part="amount">{{ $amount }}</span>@if ( $withTax )<span data-scope="price" data-part="tax">incl. tax</span>@endif</span>
