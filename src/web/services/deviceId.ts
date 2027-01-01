import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'saimantrajapam:device';
let id: Promise<string> | undefined;

async function read(): Promise<string> {
  const made = [Date.now(), Math.random(), Math.random()].map((part) => part.toString(36).replace('.', '')).join('-');
  try {
    const saved = await AsyncStorage.getItem(KEY);
    if (saved) return saved;
    await AsyncStorage.setItem(KEY, made);
  } catch {
    // Without storage the ID lasts until the app closes.
  }
  return made;
}

/**
 * A random ID for this browser or app install, so a daily limit can tell anonymous people apart. It says nothing
 * about the person, and clearing the app's or browser's storage replaces it.
 */
export const deviceId = () => (id ??= read());
