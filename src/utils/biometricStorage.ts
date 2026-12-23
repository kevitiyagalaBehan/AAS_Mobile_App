import * as SecureStore from "expo-secure-store";

// The biometric token is locked behind a strong (Class 3) biometric: on Android, SecureStore
// only accepts BIOMETRIC_STRONG for requireAuthentication, so camera face unlock never qualifies.
// Every read and write shows the system biometric prompt.
const TOKEN_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
  requireAuthentication: true,
  authenticationPrompt: "Log in to AAS",
};

// A plain flag, readable without a prompt, so the app knows which login screen to open.
const FLAG_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

const KEYS = {
  token: "biometric_token",
  enabled: "biometric_enabled",
};

// True when the phone has a strong biometric enrolled that can unlock the token.
export const isBiometricAvailable = (): boolean => {
  try {
    return SecureStore.canUseBiometricAuthentication();
  } catch {
    return false;
  }
};

export const isBiometricEnabled = async (): Promise<boolean> => {
  try {
    return (await SecureStore.getItemAsync(KEYS.enabled, FLAG_OPTIONS)) === "1";
  } catch (error) {
    console.error("Failed to read biometric flag:", error);
    return false;
  }
};

// Shows the biometric prompt. Throws if the user cancels or biometrics are locked out.
export const saveBiometricToken = async (token: string) => {
  await SecureStore.setItemAsync(KEYS.token, token, TOKEN_OPTIONS);
  await SecureStore.setItemAsync(KEYS.enabled, "1", FLAG_OPTIONS);
};

export type BiometricReadResult =
  | { status: "success"; token: string }
  // The token is gone, usually because a fingerprint or face was added and Android
  // invalidated the key. The local registration has already been cleared.
  | { status: "invalidated" }
  | { status: "cancelled" }
  | { status: "lockout" }
  | { status: "error" };

// Shows the biometric prompt and returns the token once the user passes it.
export const readBiometricToken = async (): Promise<BiometricReadResult> => {
  try {
    const token = await SecureStore.getItemAsync(KEYS.token, TOKEN_OPTIONS);
    if (!token) {
      await clearBiometricRegistration();
      return { status: "invalidated" };
    }
    return { status: "success", token };
  } catch (error: any) {
    const message = String(error?.message ?? "");
    if (/cancel/i.test(message)) return { status: "cancelled" };
    if (/lockout/i.test(message)) return { status: "lockout" };
    console.error("Biometric read failed:", error);
    return { status: "error" };
  }
};

export const clearBiometricRegistration = async () => {
  try {
    await SecureStore.deleteItemAsync(KEYS.enabled, FLAG_OPTIONS);
    await SecureStore.deleteItemAsync(KEYS.token, TOKEN_OPTIONS);
  } catch (error) {
    console.error("Failed to clear biometric registration:", error);
  }
};
