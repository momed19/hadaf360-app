// Owner studio: a PIN gate (stored in the secure keystore). First run sets it.
import * as SecureStore from 'expo-secure-store';
export async function hasPin() { try { return !!(await SecureStore.getItemAsync('studio-pin')); } catch (e) { return false; } }
export async function setPin(p) { await SecureStore.setItemAsync('studio-pin', String(p)); }
export async function checkPin(p) { try { return (await SecureStore.getItemAsync('studio-pin')) === String(p); } catch (e) { return false; } }
