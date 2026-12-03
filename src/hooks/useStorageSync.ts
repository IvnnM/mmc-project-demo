import { useEffect } from 'react';

/**
 * Re-runs a page refresh when another tab changes tracker data.
 */
export function useStorageSync(onChange: () => void): void {
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key.startsWith('pgd:')) {
        onChange();
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [onChange]);
}
