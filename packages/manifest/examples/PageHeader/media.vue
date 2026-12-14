<script setup lang="ts">
import { Avatar, Badge, Button, PageHeader } from '@artisanpack-ui/vue';
</script>

<template>
  <PageHeader title="Olivia Rhye" description="olivia@example.com">
    <template #meta>
      <Badge color="success">Active</Badge>
      Customer since March 2024
    </template>
    <template #media>
      <Avatar initials="OR" />
    </template>
    <template #actions>
      <Button variant="outline" color="neutral" size="sm" leading-icon="mail">Email</Button>
      <Button size="sm">Edit customer</Button>
    </template>
  </PageHeader>
</template>
