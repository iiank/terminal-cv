import { ref } from 'vue';
import { getFile, fileNames } from '../files.js';

const HOME_DIRECTORY = 'C:\\Users\\iiankhor';
export const PROMPT = HOME_DIRECTORY + '> ';

const FIRST_COMMAND = 'git pull origin my-portfolio';
const GREETING = ['Hi!', 'My name is Iian!', 'What can I do for you?'];

const PULL_PREAMBLE = [
  'remote: Enumerating objects: 42, done.',
  'remote: Counting objects: 100% (42/42), done.',
  'remote: Compressing objects: 100% (27/27), done.',
  'remote: Total 31 (delta 14), reused 24 (delta 9), pack-reused 0',
  'Unpacking objects: 100% (31/31), 12.84 KiB | 428.00 KiB/s, done.',
  'From https://github.com/iiankhor/portfolio',
  ' * branch            my-portfolio     -> FETCH_HEAD',
  '   3f9a1c2..b7d40e8  my-portfolio     -> origin/my-portfolio',
  'Updating 3f9a1c2..b7d40e8',
  'Fast-forward'
];

const COMMAND_HELP = [
  ['dir', 'list the untracked files'],
  ['open <file>', 'open a file, for example: open contact.txt'],
  ['git status', 'show the untracked files again'],
  ['cls', 'clear the terminal'],
  ['help', 'show this list']
];
const HELP_USAGE_WIDTH = 20;

const DELAY_MS = {
  greetingLine: 420,
  beforeTyping: 600,
  typedCharacter: 55,
  beforePullOutput: 300,
  pullLine: 110,
  afterPull: 400,
  afterStatusEcho: 300,
  beforeUntrackedList: 220,
  listedFile: 140
};
const REDUCED_MOTION_DELAY_CAP_MS = 40;

// Above 10, diff stat rows wrap on a 360px-wide phone.
const MAX_DIFF_BAR_LENGTH = 10;

const OPEN_VERBS = ['open', 'type', 'cat', 'code'];
const COMPLETION_WORDS = [FIRST_COMMAND, 'git status', 'help', 'dir', 'cls', 'exit', 'open '];
const HISTORY_LIMIT = 50;

// Derived from the real data, so there are no hand-kept numbers to update.
function countInsertions(fileName) {
  return JSON.stringify(getFile(fileName).data, null, 2).split('\n').length;
}

function diffBar(count, largestCount) {
  const length = Math.max(1, Math.round((count / largestCount) * MAX_DIFF_BAR_LENGTH));
  return '+'.repeat(length);
}

function filesChangedSummary(fileCount, totalInsertions) {
  const changed = fileCount === 1 ? '1 file changed' : `${fileCount} files changed`;
  return `${changed}, ${totalInsertions} insertions(+)`;
}

function buildDiffStat() {
  const names = fileNames();
  const counts = names.map(countInsertions);
  const largestCount = Math.max(...counts);
  const nameWidth = Math.max(...names.map((name) => name.length));
  const countWidth = String(largestCount).length;
  const totalInsertions = counts.reduce((sum, count) => sum + count, 0);

  const rows = names.map((name, index) => {
    const count = counts[index];
    return ` ${name.padEnd(nameWidth)} | ${String(count).padStart(countWidth)} ${diffBar(count, largestCount)}`;
  });

  rows.push(' ' + filesChangedSummary(names.length, totalInsertions));
  return rows;
}

function findFileName(word) {
  const target = String(word || '').toLowerCase();
  if (!target) { return null; }

  const found = fileNames().find((name) => {
    const lowerName = name.toLowerCase();
    return lowerName === target || lowerName.split('.')[0] === target;
  });
  return found || null;
}

function parseCompletionInput(input) {
  const verbMatch = input.match(/^(\w+)(\s+)(.*)$/);

  if (verbMatch && OPEN_VERBS.includes(verbMatch[1].toLowerCase())) {
    const [, verb, spacing, partial] = verbMatch;
    return { kept: verb + spacing, partial, candidates: fileNames() };
  }

  return { kept: '', partial: input, candidates: fileNames().concat(COMPLETION_WORDS) };
}

function matchingCompletions(partial, candidates) {
  const lowerPartial = partial.toLowerCase();
  return candidates.filter((candidate) => candidate.toLowerCase().startsWith(lowerPartial));
}

function sharedPrefix(first, second) {
  let length = 0;
  while (
    length < first.length
    && length < second.length
    && first[length].toLowerCase() === second[length].toLowerCase()
  ) {
    length += 1;
  }
  return first.slice(0, length);
}

function commonPrefix(values) {
  return values.reduce(sharedPrefix);
}

function createCommandHistory(limit) {
  const entries = [];
  let position = null;
  let draft = '';

  function remember(entry) {
    if (!entry || entries[entries.length - 1] === entry) { return; }

    entries.push(entry);
    if (entries.length > limit) { entries.shift(); }
  }

  // Stepping forward past the newest entry restores the half-typed draft.
  function step(direction, currentInput) {
    if (position === null) {
      draft = currentInput;
      position = entries.length;
    }

    position = Math.min(entries.length, Math.max(0, position + direction));
    return position === entries.length ? draft : entries[position];
  }

  function stopBrowsing() {
    position = null;
    draft = '';
  }

  function isEmpty() {
    return entries.length === 0;
  }

  return { remember, step, stopBrowsing, isEmpty };
}

export function useTerminal(onOpenFile) {
  const lines = ref([]);
  const command = ref('');
  const busy = ref(true);
  const flashing = ref(false);

  // Announced instead of the terminal output, so screen readers hear one
  // summary rather than every line of git output.
  const status = ref('');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const history = createCommandHistory(HISTORY_LIMIT);
  let nextLineId = 0;
  let submitted = false;

  function pause(ms) {
    const duration = reduceMotion ? Math.min(ms, REDUCED_MOTION_DELAY_CAP_MS) : ms;
    return new Promise((resolve) => { setTimeout(resolve, duration); });
  }

  function announce(message) {
    status.value = message;
  }

  function appendLine(line) {
    nextLineId += 1;
    lines.value.push({ id: nextLineId, ...line });
  }

  function printLine(text, tone = '') {
    appendLine({ kind: 'text', text, tone });
  }

  function printBlankLine() {
    printLine('');
  }

  function printCommand(text) {
    appendLine({ kind: 'command', text });
  }

  function printFileLink(name) {
    appendLine({ kind: 'file', name });
  }

  function removeCursor() {
    const lastLine = lines.value[lines.value.length - 1];
    if (lastLine && lastLine.kind === 'cursor') { lines.value.pop(); }
  }

  function showCursor() {
    removeCursor();
    appendLine({ kind: 'cursor' });
  }

  async function printSlowly(texts, delayMs) {
    for (const text of texts) {
      printLine(text, 'soft');
      await pause(delayMs);
    }
  }

  async function typeIntoCommandBox(text) {
    for (const character of text) {
      command.value += character;
      await pause(DELAY_MS.typedCharacter);
    }
  }

  async function boot() {
    for (const text of GREETING) {
      printLine(text, 'bright');
      await pause(DELAY_MS.greetingLine);
    }

    showCursor();
    await pause(DELAY_MS.beforeTyping);
    await typeIntoCommandBox(FIRST_COMMAND);

    flashing.value = true;
    busy.value = false;
    announce(`Terminal ready. The command ${FIRST_COMMAND} is waiting in the box. Press Enter to run it.`);
  }

  async function runGitStatus() {
    printLine('On branch my-portfolio', 'soft');
    printLine("Your branch is up to date with 'origin/my-portfolio'.", 'soft');
    printBlankLine();
    await pause(DELAY_MS.beforeUntrackedList);

    printLine('Untracked files:', 'bright');
    printLine('  (Select the files below to read more!)', 'dim');
    printBlankLine();

    const names = fileNames();
    for (const name of names) {
      printFileLink(name);
      await pause(DELAY_MS.listedFile);
    }

    printBlankLine();
    printLine('nothing added to commit but untracked files present', 'dim');
    printBlankLine();

    announce(`${names.length} untracked files listed: ${names.join(', ')}. Select one to open it, or type open followed by the file name.`);
  }

  // Runs git status straight after, so visitors see the files without knowing the command.
  async function runGitPullThenStatus() {
    await pause(DELAY_MS.beforePullOutput);
    await printSlowly(PULL_PREAMBLE, DELAY_MS.pullLine);
    await printSlowly(buildDiffStat(), DELAY_MS.pullLine);
    printBlankLine();
    await pause(DELAY_MS.afterPull);

    printCommand('git status');
    await pause(DELAY_MS.afterStatusEcho);
    await runGitStatus();
  }

  function printHelp() {
    printLine('Available commands:', 'bright');
    for (const [usage, description] of COMMAND_HELP) {
      printLine('  ' + usage.padEnd(HELP_USAGE_WIDTH) + description, 'soft');
    }
    printBlankLine();
    printLine('  Tab completes a file name. The up and down arrows step', 'dim');
    printLine('  through commands already run.', 'dim');
    printBlankLine();
    announce('Command list printed.');
  }

  function printFileList() {
    const names = fileNames();

    printLine(`Untracked files in ${HOME_DIRECTORY}:`, 'soft');
    for (const name of names) { printFileLink(name); }
    printBlankLine();
    announce(`Files listed: ${names.join(', ')}.`);
  }

  function clearScreen() {
    lines.value = [];
    announce('Terminal cleared.');
  }

  function refuseExit() {
    printLine('This window cannot be closed. Try help instead.', 'dim');
    printBlankLine();
    announce('This window cannot be closed.');
  }

  function openFile(name) {
    announce(`Opening ${name}.`);
    onOpenFile(name);
  }

  function reportMissingFile() {
    printLine('The system cannot find the file specified.', 'dim');
    printBlankLine();
    announce('The system cannot find the file specified.');
  }

  function reportUnrecognised(input) {
    printLine(`'${input}' is not recognised as an internal or external command,`, 'dim');
    printLine('operable program or batch file.', 'dim');
    printBlankLine();
    announce(`${input} is not recognised. Type help for the list of commands.`);
  }

  const builtInCommands = new Map([
    [FIRST_COMMAND, runGitPullThenStatus],
    ['git pull', runGitPullThenStatus],
    ['git status', runGitStatus],
    ['help', printHelp],
    ['?', printHelp],
    ['cls', clearScreen],
    ['clear', clearScreen],
    ['dir', printFileList],
    ['ls', printFileList],
    ['exit', refuseExit]
  ]);

  async function runCommand(rawInput) {
    const input = rawInput.trim();
    if (!input) { return; }

    const builtIn = builtInCommands.get(input.toLowerCase());
    if (builtIn) {
      await builtIn();
      return;
    }

    const directMatch = findFileName(input);
    if (directMatch) {
      openFile(directMatch);
      return;
    }

    const [verb, requestedName] = input.split(/\s+/);
    if (!OPEN_VERBS.includes(verb.toLowerCase())) {
      reportUnrecognised(input);
      return;
    }

    const fileName = findFileName(requestedName);
    if (!fileName) {
      reportMissingFile();
      return;
    }

    openFile(fileName);
  }

  function recall(direction) {
    if (busy.value || history.isEmpty()) { return; }

    command.value = history.step(direction, command.value);
  }

  // Mimics a shell, which echoes the input before listing ambiguous matches.
  function listCompletions(typed, matches) {
    removeCursor();
    printCommand(typed);
    printLine(matches.join('   '), 'soft');
    printBlankLine();
    showCursor();
    announce(`${matches.length} matches: ${matches.join(', ')}.`);
  }

  function complete() {
    if (busy.value) { return; }

    const typed = command.value;
    const { kept, partial, candidates } = parseCompletionInput(typed);
    if (!partial) { return; }

    const matches = matchingCompletions(partial, candidates);
    if (!matches.length) { return; }

    if (matches.length === 1) {
      command.value = kept + matches[0];
      announce(`Completed to ${matches[0]}.`);
      return;
    }

    command.value = kept + commonPrefix(matches);
    listCompletions(typed, matches);
  }

  async function submit() {
    if (busy.value) { return; }

    const input = command.value;
    submitted = true;
    flashing.value = false;
    busy.value = true;

    history.remember(input.trim());
    history.stopBrowsing();

    removeCursor();
    printCommand(input);
    command.value = '';

    await runCommand(input);
    showCursor();
    busy.value = false;
  }

  function hasSubmitted() {
    return submitted;
  }

  return { lines, command, busy, flashing, status, boot, submit, recall, complete, hasSubmitted };
}
