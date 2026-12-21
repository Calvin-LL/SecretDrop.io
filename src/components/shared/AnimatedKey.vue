<script setup lang="ts">
import { useId } from "vue";
import MetalGradients from "./MetalGradients.vue";

defineProps<{
  assemble?: boolean;
  running?: boolean;
  outerOutline?: boolean;
}>();

const id = "key-" + useId();

function paint(gradient: string) {
  return `url(#${id}-${gradient})`;
}
</script>

<template>
  <svg
    viewBox="0 0 88 76"
    width="56"
    :class="{ assembly: assemble, running }"
    stroke-linejoin="round"
    stroke-linecap="round"
  >
    <defs>
      <MetalGradients :prefix="id" finish="gold" />
      <!-- Both halves of the ring share one continuous reflection. -->
      <linearGradient
        v-for="metal in outerOutline ? ['gold'] : ['gold', 'rim']"
        :key="metal"
        :id="id + '-ring-' + metal"
        :href="'#' + id + '-' + metal"
        gradientUnits="userSpaceOnUse"
        x1="24"
        x2="24"
        y1="20"
        y2="56"
        gradientTransform="rotate(38 24 38)"
      />
    </defs>

    <!-- Paint the stroke behind the entire key so no seams show between parts. -->
    <use
      v-if="outerOutline"
      :href="'#' + id + '-parts'"
      :stroke="paint('rim')"
    />
    <g
      :id="outerOutline ? id + '-parts' : undefined"
      class="key"
      :fill="paint('gold')"
      :stroke="outerOutline ? undefined : paint('rim')"
      stroke-width="4"
    >
      <!-- Slide the shaft into the ring and insert each tooth from below. -->
      <path
        class="part"
        style="--from: translateY(20px); --delay: 680ms"
        d="M55 42V53Q55 55 57 55H62Q64 55 64 53V42Z"
      />
      <path
        class="part"
        style="--from: translateY(20px); --delay: 840ms"
        d="M72 42V55Q72 57 74 57H79Q81 57 81 55V42Z"
      />
      <path
        class="part"
        style="--from: translateX(18px) scaleX(0); --delay: 370ms"
        d="M36 45V31H77Q81 31 81 35V45Z"
      />
      <path
        v-if="outerOutline"
        :fill="paint('ring-gold')"
        fill-rule="evenodd"
        d="M6 38a18 18 0 1 1 36 0a18 18 0 1 1-36 0Z
           M16 38a8 8 0 1 1 16 0a8 8 0 1 1-16 0Z"
      />
      <g v-else :fill="paint('ring-gold')" :stroke="paint('ring-rim')">
        <path
          class="part loose"
          style="--from: translate(-4px, -12px); --delay: 80ms"
          d="M6 38A18 18 0 0 1 42 38M32 38A8 8 0 0 0 16 38"
        />
        <path
          class="part loose"
          style="--from: translate(4px, 12px)"
          d="M6 38A18 18 0 0 0 42 38M32 38A8 8 0 0 1 16 38"
        />
      </g>
      <rect
        class="part collar"
        style="--from: translateY(-26px); --delay: 990ms"
        x="39"
        y="27"
        width="10"
        height="22"
        rx="4"
      />
    </g>
  </svg>
</template>

<style scoped>
.assembly {
  display: block;
  margin-inline: 8px;
}

.assembly .key {
  transform-origin: 44px 38px;
  transform: rotate(-38deg);
}

.collar {
  filter: drop-shadow(0 0.5px 0.5px rgba(0, 0, 0, 0.25));
}

@media (prefers-reduced-motion: no-preference) {
  /* Start with the link reveal, even when hydration takes a while. */
  .assembly:not(.running) * {
    animation-play-state: paused;
  }

  .assembly .part {
    transform-box: fill-box;
    transform-origin: center;
    animation: assemble 400ms cubic-bezier(0.3, 0, 0.2, 1.4) var(--delay, 0ms)
      both;
  }

  .loose {
    --initial-opacity: 1;
  }

  .assembly .key {
    animation: turn 500ms cubic-bezier(0.3, 1.4, 0.5, 1) 1250ms both;
  }
}

@keyframes assemble {
  from {
    transform: var(--from);
    opacity: var(--initial-opacity, 0);
  }
  to {
    transform: none;
    opacity: 1;
  }
}

@keyframes turn {
  from {
    transform: rotate(0);
  }
}
</style>
