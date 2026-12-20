<script setup lang="ts">
import StaticButtonBar from "./StaticButtonBar.vue";

defineProps<{
  loading?: boolean;
  loadingText?: string;
}>();

function disableLeavingBar(bar: Element) {
  bar.setAttribute("inert", "");
}
</script>

<template>
  <div class="bottom-bar-container">
    <Transition name="opacity" @before-leave="disableLeavingBar">
      <div v-if="loading" class="loading-bar">
        <div class="loading-icon" aria-hidden="true">
          <slot name="loading-icon" />
        </div>
        <div class="label" role="status">{{ loadingText }}</div>
        <slot name="loading-action" />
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
    }

    & > .label {
      flex: 1;
      color: var(--color-ink-muted);
      text-wrap: balance;

      font-size: 1.1rem;
      font-weight: 400;

      @media (max-width: 360px) {
        font-size: 1rem;
      }
    }
  }
}
</style>
