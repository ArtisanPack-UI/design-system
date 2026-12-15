<x-artisanpack-grid :columns="4">
	<x-artisanpack-stat :label="__( 'Visitors' )" value="18,240" delta="12.4%" trend="up" :description="__( 'vs previous 28 days' )" />
	<x-artisanpack-stat :label="__( 'Bounce rate' )" value="41.3%" delta="2.6 pp" trend="down" sentiment="positive" :description="__( 'vs previous 28 days' )" />
	<x-artisanpack-stat :label="__( 'Goal completions' )" value="312" delta-state="new" :description="__( 'vs previous 28 days' )" />
	<x-artisanpack-stat :label="__( 'Scroll depth' )" value="62%" delta-state="missing" :description="__( 'vs previous 28 days' )" />
</x-artisanpack-grid>
