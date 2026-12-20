<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { showSnackbar } from "@/components/layout/Snackbar/snackbar-manager";
import AnimatedKey from "@/components/shared/AnimatedKey.vue";
import AnimatedSafe from "@/components/shared/AnimatedSafe.vue";
import CardButtomBar from "@/components/shared/DownloadCopyBottonBar/DownloadCopyBottonBar.vue";
import { downloadAsTxt } from "@/helpers";
import { animateAddTextInElement } from "@/TextAnimator";

const props = defineProps<{
  keyString: string;
  cardType: "encrypt" | "decrypt";
}>();

let cancelTextAnimation: (() => void) | undefined;

const fullUrl = ref("");
const displayUrl = ref(" ".repeat(78));
const isLoading = ref(true);

onMounted(() => {
  const baseUrl = getUrlBase();

  fullUrl.value = `${baseUrl}${props.keyString}`;

  cancelTextAnimation = animateAddTextInElement(
    baseUrl,
    props.keyString,
    2000,
    (s) => {
      displayUrl.value = s;
    },
    () => {
      isLoading.value = false;
    },
  );
});

onBeforeUnmount(() => {
  cancelTextAnimation?.();
});

function getUrlBase() {
  const origin = import.meta.env.SSR
    ? ""
    : window.location.origin.replace("secretdrop.io", "SecretDrop.io");

  return `${origin}/${props.cardType}#key=`;
}

function onDownloadClick() {
  downloadAsTxt(fullUrl.value, `${props.cardType}ion-link.txt`);
}

async function onCopyClick() {
  try {
    await navigator.clipboard.writeText(fullUrl.value);

    await showSnackbar("Link copied to clipboard");
  } catch (error) {
    await showSnackbar("Failed to copy link to clipboard.");
  }
}
</script>

<template>
  <div class="link-card-url-container">
    <a
      ref="url"
      class="url"
      :class="{ loading: isLoading }"
      target="_blank"
      rel="noopener noreferrer nofollow"
      :href="fullUrl"
    >
      {{ displayUrl }}
    </a>
  </div>
  <CardButtomBar
    loading-text="Generating key on this device"
    :loading="isLoading"
    @download-click="onDownloadClick"
    @copy-click="onCopyClick"
  >
    <template #loading-icon>
      <AnimatedSafe
        v-if="cardType === 'encrypt'"
        assemble
        :running="!!fullUrl"
      />
      <AnimatedKey v-else assemble :running="!!fullUrl" />
    </template>
  </CardButtomBar>
</template>

<style lang="scss" scoped>
@use "@/styles/transitions";

.link-card-url-container {
  padding-left: 8px;
  padding-right: 8px;
  margin-bottom: 16px;

  & > a {
    // A post-quantum encryption link is over 1600 characters long, so only its
    // start is shown. Copying, downloading and clicking use the whole link.
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    overflow: hidden;

    font-family: var(--font-mono);

    transition-property: color;
    transition-duration: transitions.$transition-duration-small;
    transition-timing-function: transitions.$transition-timing-function-standard;

    overflow-wrap: break-word;
    word-break: break-all;

    color: var(--color-link);

    &.loading {
      color: var(--color-ink);

      pointer-events: none;
      cursor: default;
    }
  }
}
</style>
