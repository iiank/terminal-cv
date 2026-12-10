<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { toLines } from '../../utils/toLines.js';
import { wrapTokens } from '../../utils/wrapTokens.js';

const props = defineProps({
  data: { type: Object, required: true }
});

const MIN_COLUMNS = 20;
const PROBE_LENGTH = 50;
const ROUNDING_SLACK_PX = 1;

// A `hang` token is a leading marker that wrapped rows indent under.

function headingLine(heading) {
  return [{ className: 'dim', text: '# ' }, { className: 'bright bold', text: heading }];
}

function quoteLine(quote) {
  return [{ className: 'dim', text: '> ', hang: true }, { className: 'soft italic', text: quote }];
}

function stackGroupLines(label, items) {
  const labelLine = [{ className: 'dim', text: '- ', hang: true }, { text: label + ':' }];
  const chipLine = [{ className: 'dim', text: '    ', hang: true }];

  items.forEach((item, index) => {
    if (index > 0) { chipLine.push({ text: ' ' }); }
    chipLine.push({ className: 'chip', text: item });
  });

  return [labelLine, chipLine];
}

function sectionLines(section) {
  const lines = [headingLine(section.heading), []];

  for (const paragraph of toLines(section.paragraphs)) {
    lines.push([{ text: paragraph }]);
  }

  const quotes = toLines(section.quote);
  if (quotes.length) {
    lines.push([], ...quotes.map(quoteLine));
  }

  if (section.stack) {
    lines.push([]);
    for (const group of section.stack) {
      lines.push(...stackGroupLines(group.label, group.items));
    }
  }

  return lines;
}

function footerLines(footer) {
  return [
    [],
    [{ className: 'dim', text: '---' }],
    [
      { text: 'Last edited by ' },
      { className: 'chip', text: footer.editedBy },
      { text: ', ' + footer.editedAgo + '.' }
    ]
  ];
}

function buildMarkdownLines(data) {
  const lines = [];

  data.sections.forEach((section, index) => {
    if (index > 0) { lines.push([]); }
    lines.push(...sectionLines(section));
  });

  if (data.footer) {
    lines.push(...footerLines(data.footer));
  }

  return lines;
}

const sourceLines = buildMarkdownLines(props.data);

const codeEl = ref(null);
const columns = ref(80);
const resizeObserver = new ResizeObserver(fitColumnsToWidth);
let lastMeasuredWidth = 0;

function measureCharacterWidth(container) {
  const probe = document.createElement('span');
  probe.textContent = '0'.repeat(PROBE_LENGTH);
  probe.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;';
  container.appendChild(probe);

  const width = probe.getBoundingClientRect().width / PROBE_LENGTH;
  probe.remove();
  return width;
}

function textAreaWidth(container) {
  const line = container.querySelector('.line');
  return line.clientWidth - parseFloat(getComputedStyle(line).paddingLeft);
}

// Ignores height-only changes and sub-pixel jitter, so a re-wrap that brings in
// a scrollbar cannot keep re-triggering the observer.
function fitColumnsToWidth() {
  const container = codeEl.value;
  if (Math.abs(container.clientWidth - lastMeasuredWidth) < 2) { return; }
  lastMeasuredWidth = container.clientWidth;

  const characterWidth = measureCharacterWidth(container);
  const fittingColumns = Math.floor((textAreaWidth(container) - ROUNDING_SLACK_PX) / characterWidth);
  columns.value = Math.max(MIN_COLUMNS, fittingColumns);
}

const rows = computed(() => sourceLines.flatMap((line) => wrapTokens(line, columns.value)));

onMounted(() => { resizeObserver.observe(codeEl.value); });
onBeforeUnmount(() => { resizeObserver.disconnect(); });
</script>

<template>
  <div class="editor">
    <div class="editor-tabs">
      <span class="editor-tab">about_me.md</span>
    </div>

    <div ref="codeEl" class="editor-code">
      <p v-for="(row, rowIndex) in rows" :key="rowIndex" class="line"><span v-for="(token, tokenIndex) in row" :key="tokenIndex" :class="token.className">{{ token.text }}</span></p>
    </div>

    <div class="editor-status">
      <span>Ln {{ rows.length }}, Col 1</span>
      <span>UTF-8</span>
      <span>Markdown</span>
    </div>
  </div>
</template>
