{{-- $article->headings holds [ 'id' => …, 'label' => …, 'level' => … ] for each heading in $article->html. --}}
<x-artisanpack-outline :items="$article->headings" :title="__( 'In this article' )" />
