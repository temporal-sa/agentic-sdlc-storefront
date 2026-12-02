export const STORAGE_KEY = 'theme';

const isTheme = (v) => v === 'light' || v === 'dark';

export function resolveTheme(stored, systemPrefersDark) {
  if (isTheme(stored)) return stored;
  return systemPrefersDark ? 'dark' : 'light';
}

export function nextTheme(current) {
  return current === 'dark' ? 'light' : 'dark';
}

export function loadStoredTheme(storage) {
  if (!storage) return null;
  try {
    const value = storage.getItem(STORAGE_KEY);
    return isTheme(value) ? value : null;
  } catch {
    return null;
  }
}

export function saveTheme(storage, theme) {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, theme);
  } catch {
    // ignore storage errors
  }
}
