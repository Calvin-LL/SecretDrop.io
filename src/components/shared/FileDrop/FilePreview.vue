<script setup lang="ts">
import availabelIcons from "file-icon-vectors/dist/icons/vivid/catalog.json";
import fileSize from "filesize.js";
import mime from "mime";
import { computed } from "vue";
import { type FileContainer } from "@/types";
import Button from "../Button.vue";

// Vite's dev server exposes the CommonJS wrapper around the default export.
const getFileSizeString =
  "default" in fileSize ? (fileSize.default as typeof fileSize) : fileSize;

const props = defineProps<{
  file: FileContainer;
}>();
const iconFileExtention = computed(() => {
  const fileExtention = mime.getExtension(props.file.file.type);

  return fileExtention && availabelIcons.includes(fileExtention)
    ? fileExtention
    : "blank";
});
const fileSizeString = computed(() =>
  getFileSizeString(props.file.file.size, 0, "si").toUpperCase(),
);

const emit = defineEmits<{
  (e: "remove", file: FileContainer): void;
}>();

function removeFile() {
  emit("remove", props.file);
}
</script>

<template>
  <div class="file-preview">
    <div class="info">
      <span
        class="file-icon fiv-viv fiv-size-lg"
        :class="`fiv-icon-${iconFileExtention}`"
      />
      <div class="text">
        <div class="filename">{{ file.file.name }}</div>
        <div class="size">{{ fileSizeString }}</div>
      </div>
    </div>

    <Button text-color="secondary" icon="close" @click="removeFile" />
  </div>
</template>

<style lang="scss" scoped>
@use "@/styles/mixins";
@use "file-icon-vectors/dist/file-icon-vivid.min.css";

.file-preview {
  display: flex;
  justify-content: space-between;
  align-items: center;

  margin-top: 8px;

  padding: 8px;

  border-radius: 16px;

  background-color: mixins.alpha(var(--color-contrast), 10%);

  & > .info {
    display: flex;
    align-items: center;

    & > .file-icon {
      height: 2.5rem;
      margin-right: 8px;
    }

    & > .text {
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: flex-start;

      line-break: anywhere;

      & > .filename {
        color: var(--color-ink);
      }
      & > .size {
        color: var(--color-ink-muted);

        margin-top: 4px;
      }
    }
  }
}
</style>
