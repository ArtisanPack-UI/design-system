<?php

/**
 * The reference satellite Price as a class component.
 *
 * @package    ArtisanPack_UI
 * @subpackage DesignSystem
 *
 * @since      1.1.0
 */

declare( strict_types=1 );

namespace ArtisanPackUI\DesignSystem\Testing\Tests\Reference\Components;

use Illuminate\View\Component;

/**
 * A test-only satellite Price (#144), registered through
 * `Blade::componentNamespace()` rather than an alias, with the same markup as
 * the anonymous reference in `Reference/satellite`.
 *
 * @since 1.1.0
 */
final class Price extends Component
{
	/**
	 * Creates the price.
	 *
	 * @since 1.1.0
	 *
	 * @param  string $amount  The formatted amount.
	 * @param  bool   $withTax Adds the tax note.
	 */
	public function __construct(
		public string $amount = '',
		public bool $withTax = false,
	) {
	}

	/**
	 * The template.
	 *
	 * @since 1.1.0
	 *
	 * @return string The inline Blade template.
	 */
	public function render(): string
	{
		return <<<'BLADE'
<span class="ec-price" data-scope="price" data-part="root"><span data-scope="price" data-part="amount">{{ $amount }}</span>@if ( $withTax )<span data-scope="price" data-part="tax">incl. tax</span>@endif</span>
BLADE;
	}
}
