
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// Token goes to SecureStore on device; web preview falls back to AsyncStorage.
const secure = Platform.OS !== 'web';
export const tokenStore = {
  async get() { try { return secure ? await SecureStore.getItemAsync('wl_token') : await AsyncStorage.getItem('wl_token'); } catch { return null; } },
  async set(v) { try { secure ? await SecureStore.setItemAsync('wl_token', v) : await AsyncStorage.setItem('wl_token', v); } catch {} },
  async clear() { try { secure ? await SecureStore.deleteItemAsync('wl_token') : await AsyncStorage.removeItem('wl_token'); } catch {} },
};
export const cache = {
  async get(key, fallback = null) {
    try { const v = await AsyncStorage.getItem('wl_' + key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
  },
  async set(key, value) { try { await AsyncStorage.setItem('wl_' + key, JSON.stringify(value)); } catch {} },
  async remove(key) { try { await AsyncStorage.removeItem('wl_' + key); } catch {} },
};
