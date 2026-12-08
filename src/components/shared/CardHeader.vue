<script setup lang="ts">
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
      <span
        v-if="icon"
        class="icon"
        :class="[`material-icons-${iconStyle}`, color]"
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

    margin-bottom: 4px;

    & > .title {
      font-size: 1.5rem;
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
  }

  & > .subtitle {
    color: var(--color-ink-muted);

    :deep(span.warning) {
      color: var(--color-danger);
    }
  }
}
</style>
