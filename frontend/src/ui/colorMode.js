/* Light / dark mode for the whole app: remembered in this browser. */
import { createContext, useContext } from 'react';

export const COLOR_MODE_KEY = 'agnes-color-mode';
export const ColorModeContext = createContext({ mode: 'light', toggle: () => {} });
export const useColorMode = () => useContext(ColorModeContext);
export const savedMode = () => {
  try { return localStorage.getItem(COLOR_MODE_KEY) === 'dark' ? 'dark' : 'light'; } catch { return 'light'; }
};
