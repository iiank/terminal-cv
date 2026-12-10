<script setup>
import { ref, watch, nextTick, onMounted } from 'vue';
import { useTerminal, PROMPT } from '../composables/useTerminal.js';
import FileIcon from './FileIcon.vue';

const emit = defineEmits(['open-file']);

const outputEl = ref(null);
const inputEl = ref(null);

const {
  lines, command, busy, flashing, status,
  boot, submit, recall, complete, hasSubmitted
} = useTerminal((name) => emit('open-file', name));

const hasFinePointer = window.matchMedia('(pointer: fine)').matches;

// An empty box lets Tab move focus on, so the keyboard is never trapped.
function handleTab(event) {
  if (event.shiftKey || !command.value.trim()) { return; }

  event.preventDefault();
  complete();
}

async function scrollToNewestLine() {
  await nextTick();
  outputEl.value.scrollTop = outputEl.value.scrollHeight;
}

// Mouse users only, so a phone keyboard never opens by itself.
async function refocusInputWhenIdle(isBusy) {
  if (isBusy || !hasFinePointer || !hasSubmitted()) { return; }

  await nextTick();
  inputEl.value.focus({ preventScroll: true });
}

watch(() => lines.value.length, scrollToNewestLine);
watch(busy, refocusInputWhenIdle);

onMounted(boot);
</script>

<template>
  <section class="window window-terminal" aria-label="Terminal">
    <div class="titlebar">
      <span class="titlebar-icon" aria-hidden="true"></span>
      <p class="titlebar-title">Terminal.exe</p>
      <div class="titlebar-controls" aria-hidden="true">
        <span class="titlebar-btn">_</span>
        <span class="titlebar-btn">&#9633;</span>
        <span class="titlebar-btn titlebar-btn-close">&times;</span>
      </div>
    </div>

    <!-- Not a live region: the status line below announces a summary instead. -->
    <div
      ref="outputEl"
      class="terminal"
      role="region"
      tabindex="0"
      aria-label="Terminal output">
      <p v-for="line in lines" :key="line.id" :class="{ 'is-file': line.kind === 'file' }">
        <span v-if="line.kind === 'text'" :class="line.tone">{{ line.text }}</span>
        <template v-else-if="line.kind === 'command'"><span class="soft">{{ PROMPT }}</span><span class="bright">{{ line.text }}</span></template>
        <button
          v-else-if="line.kind === 'file'"
          type="button"
          class="file-link"
          @click="emit('open-file', line.name)"><FileIcon class="file-link-icon" :name="line.name" />{{ line.name }}</button>
        <template v-else><span class="soft">{{ PROMPT }}</span><span class="cursor" aria-hidden="true"></span></template>
      </p>
    </div>

    <p class="sr-only" role="status">{{ status }}</p>

    <div class="promptbar">
      <label class="sr-only" for="command-input">Type a command</label>
      <input
        id="command-input"
        ref="inputEl"
        v-model="command"
        class="promptbar-input"
        type="text"
        autocomplete="off"
        autocapitalize="off"
        autocorrect="off"
        spellcheck="false"
        enterkeyhint="go"
        :disabled="busy"
        @keydown.enter.prevent="submit"
        @keydown.up.prevent="recall(-1)"
        @keydown.down.prevent="recall(1)"
        @keydown.tab="handleTab">
      <button
        class="promptbar-button"
        :class="{ 'is-flashing': flashing }"
        type="button"
        :disabled="busy"
        @click="submit">
        Enter
      </button>
    </div>
  </section>
</template>
