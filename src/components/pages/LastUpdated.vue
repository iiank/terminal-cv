<script setup>
const props = defineProps({
  data: { type: Object, required: true }
});

const MS_PER_DAY = 86400000;

const displayDate = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

// new Date silently rolls 31-02-2026 into March, so the parts are read back.
function isSameCalendarDate(date, day, month, year) {
  return date.getDate() === day && date.getMonth() === month - 1 && date.getFullYear() === year;
}

// Throws on a bad date so the mistake surfaces in development, not as a wrong table.
function parseDayMonthYear(value) {
  const [day, month, year] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);

  if (!isSameCalendarDate(date, day, month, year)) {
    throw new Error('last-updated.json: "' + value + '" is not a valid DD-MM-YYYY date.');
  }
  return date;
}

function daysSince(date) {
  return Math.floor((Date.now() - date.getTime()) / MS_PER_DAY);
}

function toLogRow(page) {
  const updated = parseDayMonthYear(page.updated);
  const age = daysSince(updated);

  return {
    file: page.file,
    note: page.note,
    age,
    shown: displayDate.format(updated),
    stale: age > props.data.reviewAfterDays
  };
}

function oldestFirst(a, b) {
  return b.age - a.age;
}

const rows = props.data.pages.map(toLogRow).sort(oldestFirst);
const staleCount = rows.filter((row) => row.stale).length;
const deployedAt = new Date(__BUILD_TIME__).toLocaleString('en-GB');
</script>

<template>
  <div class="devlog">
    <p class="devlog-banner">
      When each page on this site was last updated, so you can tell how current the details are.
    </p>

    <dl class="devlog-summary">
      <div>
        <dt>Oldest page</dt>
        <dd>{{ rows[0].age }} days</dd>
      </div>
      <div>
        <dt>Needs review</dt>
        <dd>{{ staleCount }} of {{ rows.length }}</dd>
      </div>
      <div>
        <dt>Review after</dt>
        <dd>{{ props.data.reviewAfterDays }} days</dd>
      </div>
      <div>
        <dt>Site deployed</dt>
        <dd>{{ deployedAt }}</dd>
      </div>
    </dl>

    <table class="devlog-table">
      <thead>
        <tr>
          <th scope="col">File</th>
          <th scope="col">Updated</th>
          <th scope="col">Age</th>
          <th scope="col">Note</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.file" :class="{ 'is-stale': row.stale }">
          <td>{{ row.file }}</td>
          <td>{{ row.shown }}</td>
          <td>{{ row.age }}d<span v-if="row.stale" class="devlog-flag">review</span></td>
          <td>{{ row.note }}</td>
        </tr>
      </tbody>
    </table>

    <p class="devlog-hint">Anything past {{ props.data.reviewAfterDays }} days is flagged for a rewrite.</p>
  </div>
</template>
