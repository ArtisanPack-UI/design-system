{{-- Broken on purpose: the spinner needs the icon too. --}}
@props( [ 'leadingIcon' => null, 'loading' => false, 'variant' => 'solid', 'color' => 'primary', 'size' => 'md', 'disabled' => false ] )
<button class="apui-probe"><span data-scope="probe" data-part="label">{{ $slot }}</span>@if ( $leadingIcon )<span data-scope="probe" data-part="icon"></span>@endif @if ( $leadingIcon && $loading )<span data-scope="probe" data-part="spinner"></span>@endif</button>
