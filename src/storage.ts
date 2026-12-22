import { File, Paths } from 'expo-file-system';

/** Reads a small JSON file saved by the app; null if missing or damaged. */
export function loadJson<T>(name: string, parse: (text: string) => T | null): T | null {
  try {
    const file = new File(Paths.document, name);
    return file.exists ? parse(file.textSync()) : null;
  } catch {
    return null;
  }
}

/** Saves a small JSON file, or deletes it when `value` is null. */
export function saveJson(name: string, value: object | null): void {
  try {
    const file = new File(Paths.document, name);
    if (value) file.writeSync(JSON.stringify(value));
    else if (file.exists) file.delete();
  } catch {
    // The app works without saved data; it only starts slower next time.
  }
}
