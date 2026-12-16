<script setup lang="ts">
import { LockedField } from '@artisanpack-ui/vue';
</script>

<template>
  <div style="display: grid; gap: 16px">
    <LockedField
      label="Tenant resolver"
      value="Domain"
      file="config/analytics.php"
      source="analytics.tenancy.resolver"
    />
    <LockedField
      label="Keep raw events for"
      value="13 months"
      source="analytics.retention.events"
    />
    <LockedField label="Global Privacy Control" value="Always honored" :badge="false">
      <template #reason>
        Analytics always honors Global Privacy Control, so it can't be turned off.
      </template>
    </LockedField>
  </div>
</template>
