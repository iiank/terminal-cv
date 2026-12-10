<script setup>
import { shallowRef, onMounted, onBeforeUnmount } from 'vue';
import ThemeSwitch from './components/ThemeSwitch.vue';
import TerminalWindow from './components/TerminalWindow.vue';
import FileViewer from './components/FileViewer.vue';
import { getFile } from './files.js';

// The open file lives in the URL hash, so pages can be linked to and Back closes
// the viewer. Shallow, because a component must not be made reactive.
const activeFile = shallowRef(null);

// False when the visitor arrived on a link, as Back would then leave the site.
let closingCanGoBack = false;

function fileFromHash() {
  return getFile(decodeURIComponent(window.location.hash.slice(1)));
}

function syncViewerWithHash() {
  activeFile.value = fileFromHash();
  if (!activeFile.value) { closingCanGoBack = false; }
}

function openFile(name) {
  closingCanGoBack = true;
  window.location.hash = encodeURIComponent(name);
}

function clearHashInPlace() {
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
}

function closeFile() {
  if (closingCanGoBack) {
    closingCanGoBack = false;
    window.history.back();
    return;
  }

  // replaceState fires no hashchange.
  clearHashInPlace();
  activeFile.value = null;
}

onMounted(() => {
  syncViewerWithHash();
  window.addEventListener('hashchange', syncViewerWithHash);
});

onBeforeUnmount(() => {
  window.removeEventListener('hashchange', syncViewerWithHash);
});
</script>

<template>
  <!-- inert keeps keyboard focus inside the viewer while a file is open. -->
  <main class="screen" :inert="activeFile ? true : null">
    <h1 class="sr-only">Iian Khor</h1>

    <header class="topbar">
      <ThemeSwitch />
    </header>

    <TerminalWindow @open-file="openFile" />

    <p class="hint">Type <span>help</span> once the terminal is ready.</p>
  </main>

  <FileViewer v-if="activeFile" :file="activeFile" @close="closeFile" />
</template>
