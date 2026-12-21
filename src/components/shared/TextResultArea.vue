<script setup lang="ts">
import { ref, watch } from "vue";
import CardHeader from "@/components/shared/CardHeader.vue";
import CollapseTransition from "@/components/shared/CollapseTransition.vue";
import CryptAnimation from "@/components/shared/CryptButtonBar/CryptAnimation.vue";
import MessageTextArea from "@/components/shared/MessageTextArea.vue";
import DownloadCopyBottonBar from "./DownloadCopyBottonBar/DownloadCopyBottonBar.vue";

const props = withDefaults(
  defineProps<{
    type: "encrypt" | "decrypt";
    title: string;
    text: string;
    loading: boolean;
    loadingText: string;
    fontSize?: "big" | "small";
    monospace?: boolean;
  }>(),
  {
    fontSize: "small",
  },
);

const emit = defineEmits<{
  downloadClick: [e: MouseEvent];
  copyClick: [e: MouseEvent];
  enterPressed: [e: KeyboardEvent];
}>();

const result = ref<HTMLElement>();
const expanded = ref(false);

// Wait for the footer to reach its final position. A repeat run is already expanded.
watch(
  () => expanded.value && props.loading,
  (showing) => {
    if (!showing || !result.value) return;
    if (result.value.getBoundingClientRect().bottom <= window.innerHeight)
      return;

    result.value.scrollIntoView({
      block: "end",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  },
  { flush: "post" },
);
</script>

<template>
  <CollapseTransition
    :hidden="!text"
    @after-enter="expanded = true"
    @before-leave="expanded = false"
  >
    <div ref="result" class="result-container">
      <CardHeader :title="title">
        <slot name="subtitle"></slot>
      </CardHeader>

      <MessageTextArea
        :message="text"
        :font-size="fontSize"
        :monospace="monospace"
        @enter-pressed="emit('enterPressed', $event)"
        disabled
      />

      <DownloadCopyBottonBar
        :loading-text="loadingText"
        :loading="loading"
        @download-click="emit('downloadClick', $event)"
        @copy-click="emit('copyClick', $event)"
      >
        <template #loading-icon>
          <CryptAnimation :type="type" />
        </template>
      </DownloadCopyBottonBar>
    </div>
  </CollapseTransition>
</template>

<style scoped>
.result-container {
  scroll-margin-bottom: 3rem;
}
</style>
