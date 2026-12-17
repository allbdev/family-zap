/**
 * Reads whether the on-device language model (expo-ai) can run on this device right now.
 * Checking never starts a download and never sends anything off the device.
 */
import { getAvailabilityAsync, type ModelAvailability } from 'expo-ai';
import { useCallback, useEffect, useState } from 'react';

export type ModelAvailabilityState =
  | { phase: 'checking' }
  | { phase: 'done'; availability: ModelAvailability }
  | { phase: 'failed'; message: string };

/**
 * Checks model availability once on mount.
 *
 * @returns the current check state and `refresh`, which runs the check again (for example after
 * the user turns on Apple Intelligence in Settings). A `done` result can still be `unavailable`:
 * that is an answer, not an error. `failed` means the check itself threw.
 */
export function useModelAvailability() {
  const [state, setState] = useState<ModelAvailabilityState>({ phase: 'checking' });

  useEffect(() => {
    let cancelled = false;
    void checkAvailability().then((next) => {
      if (!cancelled) setState(next);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const refresh = useCallback(async () => {
    setState({ phase: 'checking' });
    setState(await checkAvailability());
  }, []);

  return { state, refresh };
}

/** Runs one availability check and folds a thrown error into the `failed` state. */
async function checkAvailability(): Promise<ModelAvailabilityState> {
  try {
    return { phase: 'done', availability: await getAvailabilityAsync() };
  } catch (error) {
    return { phase: 'failed', message: error instanceof Error ? error.message : String(error) };
  }
}
