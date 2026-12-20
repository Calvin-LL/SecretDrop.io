<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import CollapseTransition from "@/components/shared/CollapseTransition.vue";

const props = withDefaults(
  defineProps<{
    placeholder?: string;
    message: string;
    disabled?: boolean;
    hidden?: boolean;
    fontSize?: "big" | "small";
    monospace?: boolean;
    disableSpellcheck?: boolean;
  }>(),
  {
    fontSize: "small",
  },
);

const emit = defineEmits<{
  "update:message": [message: string];
  enterPressed: [e: KeyboardEvent];
}>();

const textarea = ref<HTMLTextAreaElement>();

onMounted(() => {
  if (CSS.supports("field-sizing", "content")) {
    // Preserve the outgoing result's height until its collapse finishes.
    watch(
      () => props.disabled && !props.message,
      (emptyResult) => {
        if (textarea.value) {
          textarea.value.style.height = emptyResult
            ? `${textarea.value.offsetHeight}px`
            : "";
        }
      },
    );
    return;
  }

  // Older browsers need a fresh measurement after Vue updates the field.
  watch(
    [() => props.message, () => props.fontSize, () => props.disabled],
    async () => {
      updateTextAreaHeight();
      // The first paste can start loading the font used for encrypted text.
      if (document.fonts.status === "loading") {
        await document.fonts.ready;
        updateTextAreaHeight();
      }
    },
    { flush: "post" },
  );
  addEventListener("resize", updateTextAreaHeight);
});

onBeforeUnmount(() => {
  removeEventListener("resize", updateTextAreaHeight);
});

function onInput(e: Event) {
  const target = e.target as HTMLTextAreaElement;
  emit("update:message", target.value);
}

function updateTextAreaHeight() {
  if (!textarea.value || (props.disabled && !props.message)) {
    return;
  }

  textarea.value.style.height = "auto";
  textarea.value.style.height =
    Math.max(textarea.value.scrollHeight, 100) + "px";
}
</script>

<template>
  <CollapseTransition :hidden="hidden">
    <div class="textarea-container">
      <textarea
        ref="textarea"
        :class="[fontSize, { monospace }]"
        :placeholder="placeholder"
        :readonly="disabled"
        :value="message"
        :spellcheck="!disableSpellcheck"
        @input="onInput"
        @keydown.ctrl.enter.exact.prevent="
          !disabled && emit('enterPressed', $event)
        "
        @keydown.meta.enter.exact.prevent="
          !disabled && emit('enterPressed', $event)
        "
      />
    </div>
  </CollapseTransition>
</template>

<style lang="scss" scoped>
.textarea-container {
  padding-left: 8px;
  padding-right: 8px;
  padding-bottom: 8px;

  & > textarea {
    color: var(--color-ink);

    width: 100%;
    min-height: 100px;
    field-sizing: content;

    box-sizing: border-box;

    resize: none;
    border: none;
    outline: none;
    overflow-y: hidden;

    padding: 0px;
    margin: 0px;

    background-color: transparent;

    font-family: var(--font-serif);
    word-break: break-all;
    line-break: anywhere;

    font-size: 1rem;

    &::placeholder {
      color: var(--color-ink-muted);
      font-family: var(--font-serif);
    }

    &.big {
      font-size: 1.2rem;
    }

    &.monospace {
      font-family: var(--font-mono);
    }
  }
}
</style>
