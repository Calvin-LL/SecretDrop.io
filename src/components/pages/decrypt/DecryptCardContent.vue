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
  parseDecryptionKey,
  V1_VERSION_CODE,
  VersionMismatchError,
  type DecryptionKey,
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
const decryptedMessage = ref("");

// a promise because the code for older keys is only downloaded when needed
let decryptionKey: Promise<DecryptionKey>;
let decryptedText: DownloadableText;

onMounted(async () => {
  try {
    decryptionKey = parseDecryptionKeyInCard(getKeyFromUrlInCard());
    isLegacyKey.value = (await decryptionKey).version === V1_VERSION_CODE;

    checkSubtleCryptoInCard();
  } catch (err) {
    error.value = err as Error;
  }
});

async function parseDecryptionKeyInCard(key: string): Promise<DecryptionKey> {
  try {
    return await parseDecryptionKey(key);
  } catch (error) {
    throw new CardError(
      "Invalid key",
      "The key in the URL is invalid. Please make sure you have the correct URL.",
      error as Error,
    );
  }
}

watch(message, () => {
  decryptedMessage.value = "";
});

async function onDecryptClick() {
  try {
    switch (type.value) {
      case "text":
        await decryptText();
        break;
      case "file":
        await decryptFile();
        break;
    }
  } catch (error) {
    if (error instanceof VersionMismatchError) {
      throw new CardError(
        "Wrong decryption link",
        "This was encrypted with a different encryption link. Please use the decryption link that was generated together with that encryption link.",
        error,
      );
    }

    throw new CardError(
      "Failed to decrypt",
      "Failed to decrypt the message. Please make sure you have the correct URL and the message is not corrupted.",
      error as Error,
    );
  }
}

function onDownloadClick() {
  decryptedText.download();
}

async function onCopyClick() {
  try {
    await navigator.clipboard.writeText(decryptedText.content);

    await showSnackbar("Link copied to clipboard");
  } catch (error) {
    await showSnackbar("Failed to copy link to clipboard.");
  }
}

async function onEnterPressed() {
  if (type.value === "text") {
    await onDecryptClick();
  }
}

const textAnimator = new TextAnimator((s) => {
  decryptedMessage.value = s;
});

let sessionId = 0;

async function decryptText() {
  if (message.value.length === 0) {
    return;
  }

  const currentSessionId = ++sessionId;

  textAnimator.stopPreviousAnimation();

  const key = await decryptionKey;
  const encryptedMessage = message.value.trim();

  loadingResult.value = true;
  decryptedText = await key.decryptText(encryptedMessage, (payloadLength) => {
    textAnimator.startAnimation(payloadLength);
  });

  if (currentSessionId !== sessionId) {
    return;
  }

  textAnimator.endAnimation(
    decryptedText.content,
    decryptedMessage.value,
    () => {
      loadingResult.value = false;
    },
  );
}

async function decryptFile() {
  if (files.value.length === 0) {
    return;
  }

  const key = await decryptionKey;

  loadingResult.value = true;

  // Start downloads immediately, even if the key is still turning.
  const animation = matchMedia("(prefers-reduced-motion: no-preference)")
    .matches
    ? delay(2750)
    : undefined;

  for (const file of files.value) {
    const decryptedFile = await key.decryptFile(
      await file.file.arrayBuffer(),
      file.file.name,
    );

    decryptedFile.download();
  }

  await animation;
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
    <LegacyKeyWarning v-if="isLegacyKey" type="decrypt" />
    <MessageTextArea
      v-model:message="message"
      placeholder="Paste the encrypted message here"
      :font-size="message.length > 0 ? 'small' : 'big'"
      :disabled="loadingResult || type === 'file'"
      :hidden="type === 'file'"
      @enter-pressed="onEnterPressed"
      disableSpellcheck
      monospace
    />
    <OrText :hidden="type !== undefined" />
    <FileDrop
      v-model:files="files"
      color="black"
      text="Drop encrypted files here or click here to select encrypted files to decrypt"
      drop-text="Drop to decrypt"
      :disabled="loadingResult || type === 'text'"
      :hidden="type === 'text'"
    />

    <CryptButtonBar
      :loading="loadingResult"
      :can-clear="type === 'text'"
      loading-text="Decrypting on this device"
      type="decrypt"
      @crypt-click="onDecryptClick"
      @clear-click="onClearClick"
    />

    <TextResultArea
      title="Decrypted Message"
      :text="decryptedMessage"
      :loading="loadingResult"
      font-size="big"
      @download-click="onDownloadClick"
      @copy-click="onCopyClick"
    />
  </CardErrorBoundary>
</template>
