<script setup lang="ts">
defineProps<{
  prefix: string;
  finish?: "silver" | "gold";
}>();
</script>

<template>
  <linearGradient :id="prefix + '-rim'" x1="50%" y1="0%" x2="50%" y2="100%">
    <stop class="rim-top" stop-color="#243B42" />
    <stop class="rim-bottom" offset="1" stop-color="#011E24" />
  </linearGradient>
  <linearGradient
    v-if="finish === 'gold'"
    :id="prefix + '-gold'"
    x1="50%"
    y1="0%"
    x2="50%"
    y2="100%"
  >
    <stop stop-color="#FFF19D" />
    <stop offset=".5" stop-color="#FFCB36" />
    <stop offset="1" stop-color="#D9870A" />
  </linearGradient>
  <linearGradient
    v-else
    :id="prefix + '-silver'"
    x1="50%"
    y1="0%"
    x2="50%"
    y2="100%"
  >
    <stop stop-color="#F7FAF9" />
    <stop offset="1" stop-color="#8E949D" />
  </linearGradient>
</template>

<style scoped>
@media (prefers-color-scheme: dark) {
  .rim-top {
    stop-color: #7d8790;
  }

  .rim-bottom {
    stop-color: #505661;
  }
}
</style>
