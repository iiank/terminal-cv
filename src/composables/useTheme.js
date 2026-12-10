import { ref } from 'vue';

// Also hard-coded in the inline script in index.html.
const STORAGE_KEY = 'terminal-cv-theme';

// index.html already chose the theme before first paint.
const theme = ref(document.documentElement.dataset.theme);

function saveTheme(value) {
  try {
    localStorage.setItem(STORAGE_KEY, value);
  } catch {
    // Storage blocked: the choice lasts for this visit only.
  }
}

function toggleTheme() {
  theme.value = theme.value === 'light' ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme.value;
  saveTheme(theme.value);
}

export function useTheme() {
  return { theme, toggleTheme };
}
