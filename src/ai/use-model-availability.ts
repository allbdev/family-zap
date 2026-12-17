/**
 * Reads whether the on-device language model (expo-ai) can run on this device right now, and
 * offers to download it where the platform allows (Android, web). Checking never starts a
 * download and never sends anything off the device.
 */
import { getAvailabilityAsync, prepareAsync, type ModelAvailability } from 'expo-ai';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { describeModelError } from '@/ai/errors';

export type ModelAvailabilityState =
  | { phase: 'checking' }
  | { phase: 'done'; availability: ModelAvailability }
  | { phase: 'preparing'; progress: number | null }
  | { phase: 'failed'; message: string };

/**
 * Checks availability on mount and every time the app comes back to the foreground (the user may
 * have just turned on Apple Intelligence, or AICore may have finished a download).
 *
 * @returns the current state, `refresh` to check again, and `prepare` to request the model
 * download. A `done` result can still be `unavailable`: that is an answer, not an error.
 */
export function useModelAvailability() {
  const [state, setState] = useState<ModelAvailabilityState>({ phase: 'checking' });

  useEffect(() => {
    let cancelled = false;
    const check = () =>
      void checkAvailability().then((next) => {
        if (!cancelled) setState((current) => (current.phase === 'preparing' ? current : next));
      });
    check();
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') check();
    });
    return () => {
      cancelled = true;
      subscription.remove();
    };
  }, []);

  // While the system downloads the model, nothing pushes progress to us: poll so the card moves
  // on to "available" by itself instead of showing "downloading" forever.
  const isSystemDownloading = state.phase === 'done' && state.availability.status === 'downloading';
  useEffect(() => {
    if (!isSystemDownloading) return;
    const timer = setInterval(() => {
      void checkAvailability().then((next) =>
        setState((current) => (current.phase === 'preparing' ? current : next))
      );
    }, DOWNLOAD_POLL_MS);
    return () => clearInterval(timer);
  }, [isSystemDownloading]);

  const refresh = useCallback(async () => {
    setState({ phase: 'checking' });
    setState(await checkAvailability());
  }, []);

  /** Must be called from a button press: browsers require a user gesture to prepare the model. */
  const prepare = useCallback(async () => {
    setState({ phase: 'preparing', progress: null });
    try {
      const availability = await prepareAsync({
        allowDownload: true,
        onProgress: (progress) => setState({ phase: 'preparing', progress }),
      });
      setState({ phase: 'done', availability });
    } catch (error) {
      setState({ phase: 'failed', message: describeModelError(error).message });
    }
  }, []);

  return { state, refresh, prepare };
}

const DOWNLOAD_POLL_MS = 5_000;

/** Runs one availability check and folds a thrown error into the `failed` state. */
async function checkAvailability(): Promise<ModelAvailabilityState> {
  try {
    return { phase: 'done', availability: await getAvailabilityAsync() };
  } catch (error) {
    return { phase: 'failed', message: describeModelError(error).message };
  }
}
