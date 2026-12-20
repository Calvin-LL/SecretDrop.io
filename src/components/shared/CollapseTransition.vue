<script setup lang="ts">
defineProps<{
  hidden?: boolean;
}>();
</script>

<template>
  <Transition name="collapse">
    <div v-show="!hidden" class="collapse-panel" :inert="hidden">
      <slot />
    </div>
  </Transition>
</template>
