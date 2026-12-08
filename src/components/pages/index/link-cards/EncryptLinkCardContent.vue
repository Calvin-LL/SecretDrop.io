<script setup lang="ts">
import CardErrorBoundary from "@/components/shared/CardErrorBoundary/CardErrorBoundary.vue";
import { publicKeyString } from "./keyPairStore";
import LinkCardContent from "./LinkCardContent.vue";
</script>

<template>
  <CardErrorBoundary>
    <LinkCardContent cardType="encrypt" :key-string="publicKeyString" />
  </CardErrorBoundary>
</template>
