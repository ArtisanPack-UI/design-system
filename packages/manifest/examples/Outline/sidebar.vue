<script setup lang="ts">
import { Outline } from '@artisanpack-ui/vue';
import { useTemplateRef } from 'vue';

// html must already be sanitized on the server; the outline only reads its headings.
defineProps<{ html: string }>();

const article = useTemplateRef<HTMLElement>('article');
</script>

<template>
  <div class="help-layout">
    <article ref="article" v-html="html" />
    <aside class="help-layout__aside">
      <Outline :target="article" :offset="64" id-prefix="user-content-" />
    </aside>
  </div>
</template>
