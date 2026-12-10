<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';
import FileIcon from './FileIcon.vue';

defineProps({
  file: { type: Object, required: true }
});

const emit = defineEmits(['close']);

const closeButton = ref(null);
let focusBeforeOpening = null;

function closeOnEscape(event) {
  if (event.key === 'Escape') { emit('close'); }
}

// The previously focused element may no longer be on the page.
function restoreFocus() {
  if (!document.contains(focusBeforeOpening)) { return; }

  focusBeforeOpening.focus({ preventScroll: true });
}

onMounted(() => {
  focusBeforeOpening = document.activeElement;
  document.body.style.overflow = 'hidden';
  document.addEventListener('keydown', closeOnEscape);
  closeButton.value.focus({ preventScroll: true });
});

onBeforeUnmount(() => {
  document.body.style.overflow = '';
  document.removeEventListener('keydown', closeOnEscape);
  restoreFocus();
});
</script>

<template>
  <div class="viewer">
    <div class="viewer-backdrop" @click="emit('close')"></div>

    <section class="window window-viewer" role="dialog" aria-modal="true" :aria-label="file.name">
      <div class="titlebar">
        <FileIcon class="titlebar-icon titlebar-icon-file" :name="file.name" />
        <h2 class="titlebar-title">{{ file.name }}</h2>
        <div class="titlebar-controls">
          <button
            ref="closeButton"
            class="titlebar-btn titlebar-btn-close"
            type="button"
            aria-label="Close file"
            @click="emit('close')">&times;</button>
        </div>
      </div>

      <!-- Keyed by name, so switching files mounts each page afresh. -->
      <div class="viewer-body">
        <component :is="file.component" :key="file.name" :data="file.data" />
      </div>
    </section>
  </div>
</template>
