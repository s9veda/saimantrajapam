import AsyncStorage from '@react-native-async-storage/async-storage';

// The last answer to each read, shown when the API cannot be reached.
const PREFIX = 'saimantrajapam:saved:';

export async function saveResponse(key: string, data: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(PREFIX + key, JSON.stringify(data));
  } catch {
    // A full store only means this read is not available offline.
  }
}

export async function savedResponse<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
