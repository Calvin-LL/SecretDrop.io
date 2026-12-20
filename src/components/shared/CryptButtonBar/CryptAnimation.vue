<script setup lang="ts">
import { useId } from "vue";
import AnimatedKey from "@/components/shared/AnimatedKey.vue";
import AnimatedSafe from "@/components/shared/AnimatedSafe.vue";
import MetalGradients from "@/components/shared/MetalGradients.vue";

defineProps<{
  type: "encrypt" | "decrypt";
}>();

const id = useId();
const rim = `url(#${id}-rim)`;
const steel = `url(#${id}-steel)`;
const gold = `url(#${id}-gold)`;
</script>

<template>
  <div class="vault" :class="type" aria-hidden="true">
    <svg viewBox="0 0 90 60">
      <defs>
        <linearGradient :id="id + '-steel'" x2="0" y2="1">
          <stop stop-color="#f5fafc" />
          <stop offset=".32" stop-color="#a5b3be" />
          <stop offset=".45" stop-color="#d0dce1" />
          <stop offset="1" stop-color="#647381" />
        </linearGradient>
        <MetalGradients :prefix="id" finish="gold" />
        <linearGradient :id="id + '-inside'" x2="0" y2="1">
          <stop stop-color="#03191f" />
          <stop offset="1" stop-color="#435761" />
        </linearGradient>
        <clipPath :id="id + '-slot'">
          <rect x="42" width="48" height="60" />
        </clipPath>
      </defs>

      <rect
        x="21.5"
        y="9.5"
        width="41"
        height="41"
        rx="6"
        :fill="`url(#${id}-inside)`"
        :stroke="rim"
        stroke-width="5"
      />
      <rect
        x="24"
        y="12"
        width="36"
        height="36"
        rx="4"
        fill="none"
        stroke="#91a4ae"
        stroke-opacity=".45"
        stroke-width="1.5"
      />
      <g
        class="letter"
        stroke="#183138"
        stroke-width="2.8"
        stroke-linejoin="round"
      >
        <rect x="26" y="19" width="32" height="22" rx="3.5" fill="#fff8df" />
        <path d="M27 40 42 28 57 40" fill="#f3da96" stroke-width="1.6" />
        <path d="M27 21 40 31Q42 32.5 44 31L57 21" fill="#fff8df" />
        <circle cx="42" cy="31" r="3.4" :fill="gold" stroke-width="1.7" />
      </g>
    </svg>

    <div class="door">
      <svg width="100%">
        <rect width="100%" height="100%" :fill="rim" />
      </svg>
      <svg class="front" viewBox="19 7 46 46" preserveAspectRatio="none">
        <AnimatedSafe x="12" width="60" height="60" />
        <path
          v-if="type === 'decrypt'"
          d="M40 31a3.6 3.6 0 1 1 4 0l1 5h-6Z"
          fill="#173139"
        />
      </svg>
      <svg class="back" viewBox="0 0 46 46" preserveAspectRatio="none">
        <rect x="5" y="5" width="36" height="36" rx="4" :fill="steel" />
      </svg>
    </div>

    <svg v-if="type === 'decrypt'" viewBox="0 0 90 60">
      <g class="turn">
        <g :clip-path="`url(#${id}-slot)`">
          <g class="key">
            <g transform="translate(83 11) scale(-1 1)">
              <AnimatedKey width="44" height="38" />
            </g>
          </g>
        </g>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.vault {
  position: relative;
  width: 72px;
  height: 48px;
  --outside: translate(19px, 1px) rotate(-11deg) scale(1.36);
  --snap: cubic-bezier(0.3, 0, 0.2, 1.25);
}

.vault > svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.letter,
.turn {
  transform-origin: 42px 30px;
  filter: drop-shadow(0 1px 1px rgb(0 0 0 / 35%));
}

@property --vault-open {
  syntax: "<number>";
  inherits: true;
  initial-value: 0;
}

/* One rounded silhouette spans the face and the thickness of the door.
   The signed width passes through zero as the hinge turns past 90 degrees. */
.door {
  --angle: calc(105deg * var(--vault-open));
  --size: 37px;
  --swing-out: sin(var(--angle));
  --facing: cos(var(--angle));
  --face: calc(var(--size) * var(--facing));
  --front: max(0px, var(--face));
  --back: max(0px, -1 * var(--face));
  --edge: calc(6px * var(--swing-out));
  position: absolute;
  top: calc(50% - var(--size) / 2);
  left: calc(15px - var(--back) - 0.75 * var(--edge));
  width: calc(var(--front) + var(--edge) + var(--back));
  height: var(--size);
  overflow: hidden;
  border-radius: calc(7px - 4px * var(--swing-out));
  box-shadow: calc(3px * var(--swing-out)) 1px 3px
    rgb(0 15 23 / calc(0.35 * var(--swing-out)));

  /* Tilt the whole door toward the viewer without narrowing it twice. */
  --tilt: calc(-38deg * sin(2 * var(--angle)));
  transform: perspective(140px) rotateY(var(--tilt))
    scaleX(calc(1 / cos(var(--tilt)))) scaleY(calc(1 + 0.14 * var(--swing-out)));
}

.door > svg {
  position: absolute;
  top: 0;
  height: 100%;
}

/* Fade the details before they compress into a line. */
.front {
  left: 0;
  width: var(--front);
  opacity: calc(6 * var(--facing));
}

.back {
  right: 0;
  width: var(--back);
  opacity: calc(-6 * var(--facing));
}

/* A continuous brushed edge is exposed between the two faces. */
.door::after {
  content: "";
  position: absolute;
  inset: 0 auto 0 var(--front);
  width: var(--edge);
  background: linear-gradient(
    to bottom,
    rgb(255 255 255 / 40%),
    rgb(255 255 255 / 15%) 40%,
    rgb(0 0 0 / 20%)
  );
}

.turn {
  opacity: 0;
}

.decrypt .door {
  --vault-open: 1;
}

.decrypt .letter {
  transform: var(--outside);
}

@media (prefers-reduced-motion: no-preference) {
  .encrypt .letter {
    animation: put-away 780ms var(--snap) 180ms both;
  }
  .decrypt .letter {
    animation: take-out 660ms var(--snap) 1820ms both;
  }

  .door {
    animation: swing 600ms cubic-bezier(0.28, 0.12, 0.4, 1) 930ms reverse both;
  }
  .decrypt .door {
    animation-direction: normal;
    animation-delay: 1130ms;
    animation-duration: 680ms;
  }

  .door :deep(.marks) {
    transform-origin: 476px 1042px;
    animation: lock 790ms ease-in-out 1530ms both;
  }
  .decrypt .door :deep(.marks) {
    animation: lock 630ms ease-in-out 490ms reverse both;
  }
  .turn {
    animation: twist 1080ms ease-in-out both;
  }
  .key {
    animation: insert 1080ms ease-in-out both;
  }
}

@keyframes put-away {
  from {
    transform: var(--outside);
  }
  to {
    transform: none;
  }
}

@keyframes take-out {
  from {
    transform: none;
  }
  to {
    transform: var(--outside);
  }
}

@keyframes swing {
  from {
    --vault-open: 0;
  }
  to {
    --vault-open: 1;
  }
}

@keyframes lock {
  from {
    transform: rotate(0deg);
  }
  65% {
    transform: rotate(255deg);
  }
  89% {
    transform: rotate(219deg);
  }
  to {
    transform: rotate(225deg);
  }
}

@keyframes twist {
  from,
  36% {
    transform: rotate(4deg);
    opacity: 1;
  }
  68%,
  83% {
    transform: rotate(-34deg);
    opacity: 1;
  }
  to {
    transform: rotate(-29deg);
    opacity: 0;
  }
}

@keyframes insert {
  from,
  10%,
  to {
    transform: translateX(7px);
  }
  36%,
  75% {
    transform: translateX(-7px);
  }
}
</style>
