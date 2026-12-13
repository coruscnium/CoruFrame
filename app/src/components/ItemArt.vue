<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from "vue";
import Icon from "./Icon.vue";
import { kindIcon } from "../lib/equipment";

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    image?: string | null;
    marketIcon?: string | null;
    kind?: string;
    iconSize?: number;
    alt?: string;
    marketFirst?: boolean;
  }>(),
  { image: null, marketIcon: null, kind: "misc", iconSize: 20, alt: "", marketFirst: false },
);

const sources = computed(() => {
  // The item DB ships a generic placeholder for mods and arcanes; the market
  // thumb is the real art when it exists. Warframes use it too: the WFCD
  // renders are busts cropped at the helmet, the market renders are whole.
  const marketFirst =
    props.marketFirst ||
    ["mod", "upgrade", "arcane", "warframe"].includes(props.kind ?? "");
  const chain = marketFirst
    ? [props.marketIcon, props.image]
    : [props.image, props.marketIcon];
  return chain.filter((value): value is string => Boolean(value));
});
const index = ref(0);
const retried = ref(false);
const source = computed(() => {
  const base = sources.value[index.value] ?? null;
  if (!base) return null;
  if (!retried.value) return base;
  return `${base}${base.includes("?") ? "&" : "?"}retry=1`;
});

watch(sources, () => {
  index.value = 0;
  retried.value = false;
});

// The webview keeps a failed request cached and repaints the broken-image
// glyph; one cache-busted retry recovers it before moving down the chain.
function onError() {
  const base = sources.value[index.value];
  if (!retried.value && base && base.startsWith("http")) {
    retried.value = true;
  } else {
    index.value += 1;
    retried.value = false;
  }
}

function retryWhenOnline() {
  index.value = 0;
  retried.value = false;
}

watch(source, (current) => {
  if (sources.value.length && !current) window.addEventListener("online", retryWhenOnline);
  else window.removeEventListener("online", retryWhenOnline);
});

onUnmounted(() => window.removeEventListener("online", retryWhenOnline));
</script>

<template>
  <img
    v-if="source"
    v-bind="$attrs"
    :src="source"
    :alt="alt"
    loading="lazy"
    decoding="async"
    draggable="false"
    referrerpolicy="no-referrer"
    @error="onError"
  />
  <Icon
    v-else
    :name="kindIcon(kind)"
    :size="iconSize"
    :class="[$attrs.class, 'item-art-kind']"
  />
</template>
