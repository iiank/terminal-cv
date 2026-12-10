<script setup>
import { ref } from 'vue';
import EmailIcon from '~icons/mdi/email-outline';
import GithubIcon from '~icons/mdi/github';
import LinkedinIcon from '~icons/mdi/linkedin';
import CopyIcon from '~icons/mdi/content-copy';
import { toLines } from '../../utils/toLines.js';

const props = defineProps({
  data: { type: Object, required: true }
});

const MENU_ITEMS = ['File', 'Edit', 'View'];

const ICON_BY_FIELD_ID = {
  'contact-email': EmailIcon,
  'contact-github': GithubIcon,
  'contact-linkedin': LinkedinIcon
};

const introLines = toLines(props.data.intro);
const fields = props.data.fields;
const copyNote = ref('');

// Counts the plain text file the page imitates.
function countFileCharacters(intro, contactFields) {
  const fieldLines = contactFields.map((field) => field.label + ': ' + field.value);
  return [...intro, ...fieldLines].join('\n').length;
}

const characterCount = countFileCharacters(introLines, fields);

// Throws rather than render a label with a gap where its icon belongs.
function iconFor(fieldId) {
  const icon = ICON_BY_FIELD_ID[fieldId];
  if (!icon) { throw new Error('contact.json field has no icon: ' + fieldId); }
  return icon;
}

// iOS ignores select() on read-only fields, hence the explicit range.
function selectFieldText(input, value) {
  input.select();
  input.setSelectionRange(0, value.length);
}

// Selected first, so a blocked clipboard still leaves the text ready to copy.
async function copyField(field) {
  selectFieldText(document.getElementById(field.id), field.value);

  try {
    await navigator.clipboard.writeText(field.value);
    copyNote.value = field.value + ' copied to the clipboard.';
  } catch {
    copyNote.value = 'Copy is blocked here. The text is selected, so copy it manually.';
  }
}
</script>

<template>
  <div class="contact">
    <div class="contact-menu" aria-hidden="true">
      <span v-for="item in MENU_ITEMS" :key="item">{{ item }}</span>
    </div>

    <div class="contact-body">
      <div class="contact-intro">
        <p v-for="(paragraph, index) in introLines" :key="index">{{ paragraph }}</p>
      </div>

      <div v-for="field in fields" :key="field.id" class="contact-field">
        <label :for="field.id">
          <component :is="iconFor(field.id)" class="contact-icon" aria-hidden="true" />{{ field.label }}
        </label>
        <div class="contact-row">
          <input :id="field.id" type="text" :value="field.value" readonly>
          <button
            class="contact-copy"
            type="button"
            :aria-label="'Copy ' + field.label"
            @click="copyField(field)">
            <CopyIcon class="contact-copy-icon" aria-hidden="true" />
          </button>
        </div>
      </div>

      <p class="contact-note" role="status">{{ copyNote }}</p>
    </div>

    <div class="contact-status">
      <span>Ln 1, Col 1</span>
      <span>{{ characterCount }} characters</span>
    </div>
  </div>
</template>
