import { useSyncExternalStore } from 'react';
import {
  getImportedThemes,
  subscribeImportedThemes,
} from '@/lib/imported-themes';

// hydration must see the stored themes, or the provider drops a stored imported key
export const useImportedThemes = () =>
  useSyncExternalStore(
    subscribeImportedThemes,
    getImportedThemes,
    getImportedThemes
  );
