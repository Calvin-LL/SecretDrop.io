<script setup lang="ts">
import { useId } from "vue";
import MetalGradients from "./MetalGradients.vue";

defineProps<{
  assemble?: boolean;
  running?: boolean;
}>();

const id = useId();

function paint(gradient: string) {
  return `url(#${id}-${gradient})`;
}
</script>

<template>
  <svg
    viewBox="182 748 588 588"
    :class="{ assembly: assemble, running }"
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <MetalGradients :prefix="id" />

      <!-- Counter-rotate the reflections while the safe spins. -->
      <template v-if="!assemble">
        <linearGradient :id="id + '-frame'" :href="'#' + id + '-rim'">
          <animateTransform
            attributeName="gradientTransform"
            attributeType="XML"
            type="rotate"
            dur="3s"
            values="0 0.5 0.5;360 0.5 0.5;0 0.5 0.5"
            calcMode="spline"
            keySplines="0.42 0 0.58 1;0.42 0 0.58 1"
            keyTimes="0;0.5;1"
            repeatCount="indefinite"
          />
        </linearGradient>
        <linearGradient :id="id + '-door'" :href="'#' + id + '-silver'">
          <animateTransform
            attributeName="gradientTransform"
            attributeType="XML"
            type="rotate"
            dur="3s"
            values="0 0.5 0.5;360 0.5 0.5;0 0.5 0.5"
            calcMode="spline"
            keySplines="0.42 0 0.58 1;0.42 0 0.58 1"
            keyTimes="0;0.5;1"
            repeatCount="indefinite"
          />
        </linearGradient>
        <linearGradient :id="id + '-marks'" :href="'#' + id + '-silver'">
          <animateTransform
            attributeName="gradientTransform"
            attributeType="XML"
            type="rotate"
            dur="1.5s"
            values="360 0.5 0.5;0 0.5 0.5;360 0.5 0.5"
            calcMode="spline"
            keySplines="0.42 0 0.58 1;0.42 0 0.58 1"
            keyTimes="0;0.5;1"
            repeatCount="indefinite"
          />
        </linearGradient>
      </template>
      <rect
        :id="id + '-body'"
        x="273"
        y="839"
        width="406"
        height="406"
        rx="60"
        stroke-width="50"
      />
    </defs>

    <g v-if="assemble" class="safe" :stroke="paint('rim')" fill="none">
      <use v-for="n in 4" :key="n" class="corner" :href="'#' + id + '-body'" />
      <use class="panel" :href="'#' + id + '-body'" :fill="paint('silver')" />
    </g>
    <g v-else>
      <animateTransform
        attributeName="transform"
        attributeType="XML"
        type="rotate"
        dur="3s"
        values="360 476 1042;0 476 1042;360 476 1042"
        calcMode="spline"
        keySplines="0.42 0 0.58 1;0.42 0 0.58 1"
        keyTimes="0;0.5;1"
        repeatCount="indefinite"
      />
      <use
        :href="'#' + id + '-body'"
        :fill="paint('door')"
        :stroke="paint('frame')"
      />
    </g>
    <g class="dial" style="filter: drop-shadow(0 4px 4px rgba(0, 0, 0, 0.25))">
      <circle
        cx="476"
        cy="1042"
        r="111"
        :fill="paint('silver')"
        :stroke="paint('rim')"
        stroke-width="38"
      />
      <g class="marks" :fill="paint(assemble ? 'silver' : 'marks')">
        <animateTransform
          v-if="!assemble"
          attributeName="transform"
          attributeType="XML"
          type="rotate"
          dur="1.5s"
          values="0 476 1042;360 476 1042;0 476 1042"
          calcMode="spline"
          keySplines="0.42 0 0.58 1;0.42 0 0.58 1"
          keyTimes="0;0.5;1"
          repeatCount="indefinite"
        />
        <path
          d="M363 1031c-6.075 0-11 4.92-11 11s4.925 11 11 11h9c3.314 0 6-2.69 6-6v-10c0-3.31-2.686-6-6-6h-9Z"
        />
        <path
          d="M589 1031c6.075 0 11 4.92 11 11s-4.925 11-11 11h-9c-3.314 0-6-2.69-6-6v-10c0-3.31 2.686-6 6-6h9Z"
        />
        <path
          d="M465 1155c0 6.08 4.925 11 11 11s11-4.92 11-11v-9c0-3.31-2.686-6-6-6h-10c-3.314 0-6 2.69-6 6v9Z"
        />
        <path
          d="M465 929c0-6.075 4.925-11 11-11s11 4.925 11 11v9a6 6 0 0 1-6 6h-10a6 6 0 0 1-6-6v-9Z"
        />
        <path
          d="M388.319 1114.13c-4.296 4.29-4.296 11.26 0 15.55 4.295 4.3 11.26 4.3 15.556 0l6.364-6.36a6.006 6.006 0 0 0 0-8.49l-7.071-7.07a6.005 6.005 0 0 0-8.485 0l-6.364 6.37Z"
        />
        <path
          d="M548.125 954.319c4.296-4.296 11.26-4.296 15.556 0 4.296 4.296 4.296 11.26 0 15.556l-6.364 6.364a6 6 0 0 1-8.485 0l-7.071-7.071a6 6 0 0 1 0-8.485l6.364-6.364Z"
        />
        <path
          d="M563.681 1114.13c4.296 4.29 4.296 11.26 0 15.55-4.296 4.3-11.261 4.3-15.557 0l-6.363-6.36a6.004 6.004 0 0 1 0-8.49l7.071-7.07a6.005 6.005 0 0 1 8.485 0l6.364 6.37Z"
        />
        <path
          d="M403.875 954.319c-4.296-4.296-11.261-4.296-15.556 0-4.296 4.296-4.296 11.26 0 15.556l6.363 6.364a6.001 6.001 0 0 0 8.486 0l7.071-7.071a6 6 0 0 0 0-8.485l-6.364-6.364Z"
        />
      </g>
    </g>
  </svg>
</template>

<style scoped>
.assembly {
  display: block;
  width: 50px;
  margin-inline: 11px;
}

.corner {
  display: none;
}

@media (prefers-reduced-motion: no-preference) {
  .assembly:not(.running) * {
    animation-play-state: paused;
  }

  .assembly {
    --snap: cubic-bezier(0.3, 0, 0.2, 1.4);
  }

  /* Each corner is a quarter of the same outline used by the spinning safe. */
  .corner {
    display: inline;
    animation:
      join 400ms var(--snap) var(--delay) backwards,
      hide 1ms 950ms forwards;
  }

  .corner:nth-child(1) {
    clip-path: inset(50% 50% 0 0);
    --from: translate(-60px, 60px);
    --delay: 0ms;
  }

  .corner:nth-child(2) {
    clip-path: inset(50% 0 0 50%);
    --from: translate(60px, 60px);
    --delay: 120ms;
  }

  .corner:nth-child(3) {
    clip-path: inset(0 0 50% 50%);
    --from: translate(60px, -60px);
    --delay: 240ms;
  }

  .corner:nth-child(4) {
    clip-path: inset(0 50% 50% 0);
    --from: translate(-60px, -60px);
    --delay: 360ms;
  }

  .panel,
  .assembly .dial,
  .assembly .marks,
  .assembly .marks path {
    transform-origin: 476px 1042px;
  }

  .panel {
    animation: fit 400ms var(--snap) 550ms backwards;
  }

  .assembly .dial {
    animation: fit 400ms var(--snap) 850ms backwards;
  }

  .assembly .marks {
    animation: lock 580ms ease-in-out 1240ms backwards;
  }

  .assembly .marks path {
    animation: fit 260ms var(--snap) 1030ms backwards;
    --start: scale(1.7);
  }

  .assembly .marks path:nth-child(n + 5) {
    animation-delay: 1140ms;
  }
}

@keyframes join {
  from {
    transform: var(--from);
  }
  to {
    transform: none;
  }
}

@keyframes hide {
  to {
    visibility: hidden;
  }
}

@keyframes fit {
  from {
    transform: var(--start, scale(0));
    opacity: 0;
  }
  to {
    transform: none;
    opacity: 1;
  }
}

@keyframes lock {
  from {
    transform: rotate(-150deg);
  }
  70% {
    transform: rotate(18deg);
  }
  to {
    transform: rotate(0);
  }
}
</style>
