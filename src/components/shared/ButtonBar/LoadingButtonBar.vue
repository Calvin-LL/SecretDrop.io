<script setup lang="ts">
import AnimatedSafe from "@/components/shared/AnimatedSafe.vue";
import StaticButtonBar from "./StaticButtonBar.vue";

defineProps<{
  loading?: boolean;
  loadingText?: string;
}>();
</script>

<template>
  <div class="bottom-bar-container">
    <Transition name="opacity">
      <div v-if="loading" class="loading-bar">
        <div class="loading-icon" aria-hidden="true">
          <slot name="loading-icon">
            <AnimatedSafe class="animated-safe" />
          </slot>
        </div>
        <div class="label">{{ loadingText }}</div>
      </div>
      <StaticButtonBar v-else>
        <slot />
      </StaticButtonBar>
    </Transition>
  </div>
</template>

<style lang="scss" scoped>
@use "@/styles/mixins";

.bottom-bar-container {
  position: relative;

  width: 100%;
  height: 48px;

  & > .loading-bar {
    @include mixins.absolute-overlay;

    display: flex;
    justify-content: flex-start;
    align-items: center;

    & > .loading-icon {
      flex: none;
      margin-right: 8px;

      .animated-safe {
        display: block;
        width: 50px;
        margin-left: 8px;
      }
    }

    & > .label {
      color: var(--color-ink-muted);
      text-wrap: balance;

      font-size: 1.1rem;
      font-weight: 400;
    }
  }
}
</style>
