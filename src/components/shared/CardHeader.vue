<script setup lang="ts">
import AnimatedKey from "./AnimatedKey.vue";
import AnimatedSafe from "./AnimatedSafe.vue";

defineProps<{
  color?: "green" | "red";
  icon?: string;
  iconStyle?: "round" | "outlined";
  title: string;
}>();
</script>

<template>
  <div class="card-header-container">
    <div class="title-container">
      <h2 class="title">{{ title }}</h2>
      <AnimatedSafe
        v-if="icon === 'safe'"
        class="icon safe-icon"
        aria-hidden="true"
      />
      <AnimatedKey
        v-else-if="icon === 'key'"
        outer-outline
        class="icon key-icon"
        aria-hidden="true"
      />
      <span
        v-else-if="icon"
        class="icon"
        :class="[`material-icons-${iconStyle ?? 'round'}`, color]"
      >
        {{ icon }}
      </span>
    </div>
    <div class="subtitle">
      <slot></slot>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.card-header-container {
  width: 100%;
  box-sizing: border-box;
  margin-top: 8px;
  margin-bottom: 16px;
  padding-left: 8px;
  padding-right: 8px;

  & > .title-container {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    flex-direction: row;
    font-size: 1.5rem;

    margin-bottom: 4px;

    &:has(> svg.icon) {
      align-items: last baseline;
    }

    & > .title {
      font-weight: 500;
    }

    & > .icon {
      margin-left: 8px;

      &.green {
        color: var(--color-encrypt);
      }

      &.red {
        color: var(--color-decrypt);
      }
    }

    & > svg.icon {
      flex: none;
      width: 1em;
      height: 0.71em;

      @supports (height: 1cap) {
        height: 1cap;
      }
    }

    // Center the visible artwork on the capitals, keeping the left edge fixed.
    // At 24px type the safe is 24px tall and the tilted key is 22px tall.
    & > .safe-icon {
      transform: translateX(8.65%) scale(1.814);
    }

    & > .key-icon {
      transform: translate(5.03%, -3.58%) scale(1.6005) rotate(-38deg);
    }
  }

  & > .subtitle {
    color: var(--color-ink-muted);

    :deep(span.warning) {
      color: var(--color-danger);
    }
  }
}
</style>
