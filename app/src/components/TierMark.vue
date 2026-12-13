<script setup lang="ts">
import { computed } from "vue";
import ArtImage from "./ArtImage.vue";
import { relicImage } from "../lib/equipment";

const props = defineProps<{ tier: string; refinement?: string | null }>();

const label = computed(() => {
  const tier = props.tier.charAt(0).toUpperCase() + props.tier.slice(1);
  return props.refinement ? `${tier} ${props.refinement}` : tier;
});
const source = computed(() => relicImage(props.tier, props.refinement ?? "Intact"));
const letter = computed(() => props.tier.charAt(0).toUpperCase());
</script>

<template>
  <span
    class="tier-mark"
    :class="`tier-${tier.toLowerCase()}`"
    role="img"
    :aria-label="label"
    :title="label"
  >
    <ArtImage :src="source">
      <span>{{ letter }}</span>
    </ArtImage>
  </span>
</template>
