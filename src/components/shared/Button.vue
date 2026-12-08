<script setup lang="ts">
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    iconStyle?: "round" | "outlined";
    icon?: string;
    text?: string;
    buttonStyle?: "raised" | "flat" | "filled" | "fab";
    href?: string;
    textColor?: "vivid" | "primary" | "secondary";
    color?: "green" | "red";
    tintedBackground?: boolean;
    ariaLabel?: string;
  }>(),
  {
    iconStyle: "round",
    buttonStyle: "flat",
    textColor: "primary",
    color: "green",
  },
);

const emit = defineEmits<{
  click: [e: MouseEvent];
}>();

const classes = computed(() => [
  props.buttonStyle,
  props.color,
  `text-color-${props.textColor}`,
  { icon: !props.text && props.icon },
  { tinted: props.tintedBackground },
]);
</script>

<template>
  <a
    v-if="href"
    class="button"
    :class="classes"
    :href="href"
    rel="noopener noreferrer"
    :aria-label="ariaLabel"
  >
    <span
      v-if="icon"
      class="icon"
      :class="`material-icons-${iconStyle}`"
      aria-hidden="true"
      >{{ icon }}</span
    >
    <span v-if="text" class="label">{{ text }}</span>
  </a>
  <button
    v-else
    class="button"
    :class="classes"
    :aria-label="ariaLabel"
    @click="emit('click', $event)"
  >
    <span
      v-if="icon"
      class="icon"
      :class="`material-icons-${iconStyle}`"
      aria-hidden="true"
      >{{ icon }}</span
    >
    <span v-if="text" class="label">{{ text }}</span>
  </button>
</template>

<style lang="scss" scoped>
@use "@/styles/mixins";
@use "@/styles/transitions";
@use "@/styles/shadows";
@use "@/styles/button";

.button {
  all: unset;
  -webkit-tap-highlight-color: transparent;

  user-select: none;
  cursor: pointer;

  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  min-width: 64px;

  padding-right: 12px;
  padding-left: 12px;

  height: 36px;
  --buttonBorderRadius: 18px;
  border-radius: var(--buttonBorderRadius);

  background: transparent;

  transition-property: background, box-shadow, border-color;
  transition-duration: transitions.$transition-duration-tiny;
  transition-timing-function: transitions.$transition-timing-function-standard;

  text-shadow: 0 1px 0 rgb(0 0 0 / 0.06);

  &.text-color-vivid {
    &.green {
      color: var(--color-encrypt-vivid);
    }
    &.red {
      color: var(--color-decrypt-vivid);
    }
  }

  &.text-color-primary {
    color: var(--color-ink);
  }

  &.text-color-secondary {
    color: var(--color-ink-muted);
  }

  &.icon {
    min-width: unset;

    width: 48px;
    height: 48px;

    --buttonBorderRadius: 24px;
    border-radius: var(--buttonBorderRadius);
  }

  @media (hover: hover) {
    &:hover {
      background-color: mixins.alpha(var(--color-contrast), 8%);

      &.tinted.green {
        background-color: mixins.alpha(var(--color-encrypt-vivid), 8%);
      }

      &.tinted.red {
        background-color: mixins.alpha(var(--color-decrypt-vivid), 8%);
      }
    }
  }

  &:focus-visible {
    background-color: mixins.alpha(var(--color-contrast), 12%);

    outline-color: var(--color-ink);
    outline-style: solid;
    outline-width: 2px;

    &.tinted.green {
      background-color: mixins.alpha(var(--color-encrypt-vivid), 12%);
    }

    &.tinted.red {
      background-color: mixins.alpha(var(--color-decrypt-vivid), 12%);
    }
  }

  &:active {
    background-color: mixins.alpha(var(--color-contrast), 24%);

    &.tinted.green {
      background-color: mixins.alpha(var(--color-encrypt-vivid), 24%);
    }

    &.tinted.red {
      background-color: mixins.alpha(var(--color-decrypt-vivid), 24%);
    }
  }

  &.fab {
    height: 56px;
    width: 56px;
    --buttonBorderRadius: 28px;
    border-radius: var(--buttonBorderRadius);

    @include button.raised(true);
    &.green {
      @include button.filled(encrypt);
    }

    &.red {
      @include button.filled(decrypt);
    }

    & > .icon {
      height: 24px;
      width: 24px;
    }
  }

  &.raised.green {
    @include button.raised;
    @include button.filled(encrypt);
  }

  &.raised.red {
    @include button.raised;
    @include button.filled(decrypt);
  }

  &.filled.green {
    @include button.filled(encrypt);
  }

  &.filled.red {
    @include button.filled(decrypt);
  }

  &:not(.icon) > .icon {
    margin-right: 0.5rem;
  }

  &.icon > .icon {
    font-size: 1.5rem;
  }

  & > .icon {
    user-select: none;
    font-size: 1.125rem;
  }

  & > .label {
    text-decoration: none;
    text-transform: capitalize;

    font-size: 0.875rem;
    font-weight: 400;
    letter-spacing: 0.01rem;
  }
}
</style>
