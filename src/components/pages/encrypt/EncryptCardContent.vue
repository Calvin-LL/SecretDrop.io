<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, watch } from "vue";
import CardError from "@/CardError";
import { showSnackbar } from "@/components/layout/Snackbar/snackbar-manager";
import CardErrorBoundary from "@/components/shared/CardErrorBoundary/CardErrorBoundary.vue";
import CryptButtonBar from "@/components/shared/CryptButtonBar/CryptButtonBar.vue";
import FileDrop from "@/components/shared/FileDrop/FileDrop.vue";
import LegacyKeyWarning from "@/components/shared/LegacyKeyWarning.vue";
import MessageTextArea from "@/components/shared/MessageTextArea.vue";
import OrText from "@/components/shared/OrText.vue";
import TextResultArea from "@/components/shared/TextResultArea.vue";
import {
  parseEncryptionKey,
  V1_VERSION_CODE,
  type EncryptionKey,
} from "@/core";
import type { DownloadableText } from "@/core/DownloadableText";
import { checkSubtleCryptoInCard, delay, getKeyFromUrlInCard } from "@/helpers";
import { TextAnimator } from "@/TextAnimator";
import type { FileContainer } from "@/types";

const error = ref<Error>();
const isLegacyKey = ref(false);

const loadingResult = ref(false);
const message = ref("");
const files = shallowRef<FileContainer[]>([]);
const type = computed(() => {
  if (message.value.length > 0) {
    return "text";
  } else if (files.value.length > 0) {
    return "file";
  }

  return undefined;
});
const encryptedMessage = ref("");

// a promise because the code for older keys is only downloaded when needed
let encryptionKey: Promise<EncryptionKey>;
let encryptedText: DownloadableText;

onMounted(async () => {
  try {
    encryptionKey = parseEncryptionKeyInCard(getKeyFromUrlInCard());
    isLegacyKey.value = (await encryptionKey).version === V1_VERSION_CODE;

    checkSubtleCryptoInCard();
  } catch (err) {
    error.value = err as Error;
  }
});

async function parseEncryptionKeyInCard(key: string): Promise<EncryptionKey> {
  try {
    return await parseEncryptionKey(key);
  } catch (error) {
    throw new CardError(
      "Invalid key",
      "The key in the URL is invalid. Please make sure you have the correct URL.",
      error as Error,
    );
  }
}

watch(message, () => {
  encryptedMessage.value = "";
});

async function onEncryptClick() {
  try {
    switch (type.value) {
      case "text":
        await encryptText();
        break;
      case "file":
        await encryptFile();
        break;
    }
  } catch (error) {
    throw new CardError(
      "Failed to encrypt",
      "Failed to encrypt the message. Please make sure you have the correct URL.",
      error as Error,
    );
  }
}

function onDownloadClick() {
  encryptedText.download();
}

async function onCopyClick() {
  try {
    await navigator.clipboard.writeText(encryptedText.content);

    await showSnackbar("Link copied to clipboard");
  } catch (error) {
    await showSnackbar("Failed to copy link to clipboard.");
  }
}

async function onEnterPressed() {
  if (type.value === "text") {
    await onEncryptClick();
  }
}

const textAnimator = new TextAnimator((s) => {
  encryptedMessage.value = s;
});

let sessionId = 0;

async function encryptText() {
  if (message.value.length === 0) {
    return;
  }

  const currentSessionId = ++sessionId;

  textAnimator.stopPreviousAnimation();

  const key = await encryptionKey;

  loadingResult.value = true;
  encryptedText = await key.encryptText(message.value, (length) => {
    textAnimator.startAnimation(length);
  });

  if (currentSessionId !== sessionId) {
    return;
  }

  textAnimator.endAnimation(
    encryptedText.content,
    encryptedMessage.value,
    () => {
      loadingResult.value = false;
    },
  );
}

async function encryptFile() {
  if (files.value.length === 0) {
    return;
  }

  const key = await encryptionKey;

  loadingResult.value = true;

  const perFileMinTime = 3000 / files.value.length;

  for (const file of files.value) {
    await Promise.all([
      delay(perFileMinTime),
      (async () => {
        const encryptedFile = await key.encryptFile(
          await file.file.arrayBuffer(),
          file.file.name,
        );

        encryptedFile.download();
      })(),
    ]);
  }

  loadingResult.value = false;
}

function onClearClick() {
  textAnimator.stopPreviousAnimation();
  loadingResult.value = false;
  message.value = "";
  files.value = [];
}
</script>

<template>
  <CardErrorBoundary :error="error">
    <LegacyKeyWarning v-if="isLegacyKey" type="encrypt" />
    <MessageTextArea
      v-model:message="message"
      placeholder="Enter your message here"
      font-size="big"
      :disabled="loadingResult || type === 'file'"
      :hidden="type === 'file'"
      @enter-pressed="onEnterPressed"
    />
    <OrText :hidden="type !== undefined" />
    <FileDrop
      v-model:files="files"
      color="green"
      text="Drop files here or click here to select files to encrypt"
      drop-text="Drop to encrypt"
      :disabled="loadingResult || type === 'text'"
      :hidden="type === 'text'"
    />

    <CryptButtonBar
      :loading="loadingResult && type === 'file'"
      loading-text="Encrypting on this device"
      type="encrypt"
      @crypt-click="onEncryptClick"
      @clear-click="onClearClick"
    />

    <TextResultArea
      type="encrypt"
      title="Encrypted Message"
      :text="encryptedMessage"
      loading-text="Encrypting on this device"
      :loading="loadingResult && type === 'text'"
      @download-click="onDownloadClick"
      @copy-click="onCopyClick"
      monospace
    >
      <template #subtitle>
        You can post or send the encrypted files anywhere. Only the person who
        has the decryption link can decrypt the files.
      </template>
    </TextResultArea>
  </CardErrorBoundary>
</template>
