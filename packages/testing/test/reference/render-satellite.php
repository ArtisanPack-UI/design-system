<?php

/**
 * Renders the reference satellite Price's Blade fixtures with its own tag,
 * `<x-ecommerce-storefront::price>`, for the gate tests (#144):
 *
 *   php test/reference/render-satellite.php <fixtures dir> <out dir>
 *
 * @package ArtisanPack_UI
 */

declare( strict_types=1 );

use ArtisanPackUI\DesignSystem\Testing\BladeFixtureHost;
use Illuminate\Support\Facades\Blade;
use Orchestra\Testbench\Foundation\Application;

require dirname( __DIR__, 4 ) . '/vendor/autoload.php';

[ , $fixtures, $out ] = $argv + [ null, null, null ];
if ( null === $fixtures || null === $out ) {
	throw new InvalidArgumentException( 'Usage: php render-satellite.php <fixtures dir> <out dir>' );
}

Application::create();
Blade::anonymousComponentPath( dirname( __DIR__, 2 ) . '/tests-php/Reference/satellite', 'ecommerce-storefront' );

$host = new BladeFixtureHost( $fixtures, prefix: 'x-ecommerce-storefront::' );
foreach ( $host->write( [ 'Price' ], $out ) as $file ) {
	echo $file, "\n";
}
