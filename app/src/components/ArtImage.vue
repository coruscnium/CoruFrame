<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from "vue";

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{ src: string | null | undefined; alt?: string }>(),
  { src: null, alt: "" },
);

const attempt = ref(0);
const failed = ref(false);

watch(
  () => props.src,
  () => {
    attempt.value = 0;
    failed.value = false;
  },
);

// A failed image can stay cached in the webview, painting the broken-image
// glyph on every render. One cache-busted retry recovers it before giving up.
const source = computed(() => {
  if (!props.src) return null;
  if (attempt.value === 0) return props.src;
  return `${props.src}${props.src.includes("?") ? "&" : "?"}retry=${attempt.value}`;
});

function onError() {
  if (attempt.value === 0 && (props.src ?? "").startsWith("http")) {
    attempt.value = 1;
  } else {
    failed.value = true;
  }
}

function retryWhenOnline() {
  attempt.value = 0;
  failed.value = false;
}

// Only listen while an image is broken, so a launch-time outage recovers
// without leaving a listener on every image in the app.
watch(failed, (broken) => {
  if (broken) window.addEventListener("online", retryWhenOnline);
  else window.removeEventListener("online", retryWhenOnline);
});

onUnmounted(() => window.removeEventListener("online", retryWhenOnline));
</script>

<template>
  <img
    v-if="source && !failed"
    v-bind="$attrs"
    :src="source"
    :alt="alt"
    referrerpolicy="no-referrer"
    loading="lazy"
    decoding="async"
    draggable="false"
    @error="onError"
  />
  <slot v-else />
</template>
