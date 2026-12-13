import { onUnmounted, ref, watch } from "vue";

// WebKitGTK 2.50-2.54 can drop a resource load while a new page is still being
// granted in the network process: the image fires neither load nor error and
// the tile stays blank. Once the tile is on screen, a missing load is treated
// as a failure so the caller can retry with a cache-busted URL.
export function useImageRetry(onStuck: () => void, timeoutMs = 3000) {
  const image = ref<HTMLImageElement | null>(null);
  let timer: number | undefined;
  let observer: IntersectionObserver | undefined;
  let loaded = false;
  let visible = false;

  function clear() {
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timer = undefined;
    }
  }

  function arm() {
    clear();
    if (!image.value || !visible || loaded) return;
    timer = window.setTimeout(() => {
      timer = undefined;
      loaded = false;
      onStuck();
    }, timeoutMs);
  }

  function onLoad() {
    loaded = true;
    clear();
  }

  function onError() {
    loaded = false;
    clear();
    onStuck();
  }

  function observe(next: HTMLImageElement | null, previous: HTMLImageElement | null) {
    if (previous) {
      previous.removeEventListener("load", onLoad);
      previous.removeEventListener("error", onError);
      observer?.unobserve(previous);
    }
    if (!next) return;
    loaded = false;
    next.addEventListener("load", onLoad);
    next.addEventListener("error", onError);
    if (!observer) {
      observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          visible = entry.isIntersecting;
          if (visible) arm();
          else clear();
        }
      });
    }
    observer.observe(next);
  }

  watch(image, observe, { flush: "post" });

  onUnmounted(() => {
    observer?.disconnect();
    clear();
    if (image.value) {
      image.value.removeEventListener("load", onLoad);
      image.value.removeEventListener("error", onError);
    }
  });

  return {
    setRef(element: unknown) {
      image.value = element instanceof HTMLImageElement ? element : null;
    },
    rearm() {
      loaded = false;
      arm();
    },
  };
}
