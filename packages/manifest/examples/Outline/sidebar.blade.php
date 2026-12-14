{{-- $page->html must already be sanitized, such as through kses(); the outline only reads its headings. --}}
<div class="help-layout">
	<article id="help-article">
		{!! $page->html !!}
	</article>

	<aside class="help-layout__aside">
		<x-artisanpack-outline target="#help-article" :offset="64" id-prefix="user-content-" />
	</aside>
</div>
