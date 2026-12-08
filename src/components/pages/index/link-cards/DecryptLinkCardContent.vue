<script setup lang="ts">
import CardErrorBoundary from "@/components/shared/CardErrorBoundary/CardErrorBoundary.vue";
import { privateKeyString } from "./keyPairStore";
import LinkCardContent from "./LinkCardContent.vue";
</script>

<template>
  <CardErrorBoundary>
    <LinkCardContent cardType="decrypt" :key-string="privateKeyString" />
  </CardErrorBoundary>
</template>
