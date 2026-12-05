import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

type WebStorage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

const memoryFallback = new Map<string, string>();

function getBrowserStorage(): WebStorage | null {
  if (Platform.OS !== "web") {
    return null;
  }

  try {
    return (
      globalThis as unknown as {
        localStorage?: WebStorage;
      }
    ).localStorage ?? null;
  } catch {
    return null;
  }
}

export async function getStorageItem(
  key: string
): Promise<string | null> {
  if (Platform.OS !== "web") {
    return SecureStore.getItemAsync(key);
  }

  try {
    const value = getBrowserStorage()?.getItem(key);

    if (value !== null && value !== undefined) {
      return value;
    }
  } catch {
    // Fall back to in-memory storage.
  }

  return memoryFallback.get(key) ?? null;
}

export async function setStorageItem(
  key: string,
  value: string
): Promise<void> {
  if (Platform.OS !== "web") {
    await SecureStore.setItemAsync(key, value);
    return;
  }

  memoryFallback.set(key, value);

  try {
    getBrowserStorage()?.setItem(key, value);
  } catch {
    // Current session can still use memory storage.
  }
}

export async function deleteStorageItem(
  key: string
): Promise<void> {
  if (Platform.OS !== "web") {
    await SecureStore.deleteItemAsync(key);
    return;
  }

  memoryFallback.delete(key);

  try {
    getBrowserStorage()?.removeItem(key);
  } catch {
    // Ignore unavailable browser storage.
  }
}
