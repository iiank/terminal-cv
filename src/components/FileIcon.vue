<script setup>
import { computed } from 'vue';
import MarkdownIcon from '~icons/mdi/language-markdown';
import JsonIcon from '~icons/mdi/code-json';
import NotebookIcon from '~icons/mdi/notebook-outline';
import TextIcon from '~icons/mdi/file-document-outline';
import LogIcon from '~icons/mdi/file-clock-outline';
import GenericFileIcon from '~icons/mdi/file-outline';

const props = defineProps({
  name: { type: String, required: true }
});

// Imported one by one, so only these icons reach the bundle.
const ICON_BY_EXTENSION = {
  md: MarkdownIcon,
  json: JsonIcon,
  ipynb: NotebookIcon,
  txt: TextIcon,
  log: LogIcon
};

function extensionOf(fileName) {
  return fileName.split('.').pop().toLowerCase();
}

const icon = computed(() => ICON_BY_EXTENSION[extensionOf(props.name)] || GenericFileIcon);
</script>

<template>
  <component :is="icon" aria-hidden="true" />
</template>
