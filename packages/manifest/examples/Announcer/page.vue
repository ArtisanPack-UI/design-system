<script setup lang="ts">
import { announceFrom } from '@artisanpack-ui/behavior';
import { Announcer, Button } from '@artisanpack-ui/vue';

function copied(event: MouseEvent) {
  announceFrom(event.currentTarget as Element, 'Link to this view copied.');
}
</script>

<template>
  <!-- Once per page. -->
  <Announcer />

  <Button @click="copied">Copy link</Button>
</template>
