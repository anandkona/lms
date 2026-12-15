import { useSyncExternalStore } from 'react';
import { getVersion, subscribe } from '../demo/db';

/* Re-render the calling page whenever the demo store changes. Returns a version number. */
export default function useStore() {
  return useSyncExternalStore(subscribe, getVersion);
}
