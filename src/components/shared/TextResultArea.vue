<script setup lang="ts">
import CardHeader from "@/components/shared/CardHeader.vue";
import CollapseTransition from "@/components/shared/CollapseTransition.vue";
import CryptAnimation from "@/components/shared/CryptButtonBar/CryptAnimation.vue";
import MessageTextArea from "@/components/shared/MessageTextArea.vue";
import DownloadCopyBottonBar from "./DownloadCopyBottonBar/DownloadCopyBottonBar.vue";

withDefaults(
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
</script>

<template>
  <CollapseTransition :hidden="!text">
    <div class="result-container">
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
