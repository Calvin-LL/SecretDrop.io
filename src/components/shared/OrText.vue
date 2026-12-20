<script setup lang="ts">
import CollapseTransition from "@/components/shared/CollapseTransition.vue";

defineProps<{
  hidden?: boolean;
}>();
</script>

<template>
  <CollapseTransition :hidden="hidden">
    <div class="or-p">or</div>
  </CollapseTransition>
</template>

<style lang="scss" scoped>
.or-p {
  display: grid;
  place-content: center;
  color: var(--color-ink-muted);
  font-size: 1rem;
  line-height: 3rem;
}
</style>
