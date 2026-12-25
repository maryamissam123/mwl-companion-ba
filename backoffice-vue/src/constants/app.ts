// Language used before the user picks one in the switcher
export const DEFAULT_CULTURE = 'en-US'; // Starting culture

// Document states that count as "live" for the unpublish button
export const PUBLISHED_STATES = ['Published', 'PublishedPendingChanges'];

// How long "Saved" message stays on a button
export const SAVE_FEEDBACK_MS = 2000; // Milliseconds

// Colour themes
export const THEME_LIGHT = 'light';
export const THEME_DARK = 'dark';
export const THEME_STORAGE_KEY = 'mwl-theme'; // localStorage key for the saved choice
export const THEME_COLOR_VARIABLE = '--color-primary'; // CSS token the phone status bar colour is read from

// Media items shown per page in the grid
export const MEDIA_PAGE_SIZE = 8