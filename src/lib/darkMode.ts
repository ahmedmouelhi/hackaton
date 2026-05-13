const DARK_MODE_KEY = 'hakatech_dark_mode';

export function isDarkModeEnabled(): boolean {
  return localStorage.getItem(DARK_MODE_KEY) === 'true';
}

export function setDarkMode(enabled: boolean): void {
  localStorage.setItem(DARK_MODE_KEY, enabled ? 'true' : 'false');
  if (enabled) {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
}

export function initDarkMode(): boolean {
  const enabled = isDarkModeEnabled();
  if (enabled) {
    document.documentElement.classList.add('dark');
  }
  return enabled;
}
