import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

const isWeb = Platform.OS === "web";

export async function saveItem(key, value) {
  if (value === undefined || value === null) {
    await deleteItem(key);
    return;
  }

  const stringValue = typeof value === "string" ? value : JSON.stringify(value);

  try {
    if (isWeb) {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(key, stringValue);
      }
      return;
    }
    await SecureStore.setItemAsync(key, stringValue);
  } catch (err) {
    console.warn(`Error guardando "${key}" en storage:`, err);
  }
}

export async function getItem(key) {
  try {
    if (isWeb) {
      if (typeof localStorage !== "undefined") {
        return localStorage.getItem(key);
      }
      return null;
    }
    return await SecureStore.getItemAsync(key);
  } catch (err) {
    console.warn(`Error leyendo "${key}" de storage:`, err);
    return null;
  }
}

export async function deleteItem(key) {
  try {
    if (isWeb) {
      if (typeof localStorage !== "undefined") {
        localStorage.removeItem(key);
      }
      return;
    }
    await SecureStore.deleteItemAsync(key);
  } catch (err) {
    console.warn(`Error eliminando "${key}" de storage:`, err);
  }
}