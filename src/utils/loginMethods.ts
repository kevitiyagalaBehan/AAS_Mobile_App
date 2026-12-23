import { buildDeviceInfo } from "./deviceInfo";
import { registerBiometric, revokeBiometric, revokePin } from "./pimsApi";
import {
  clearPinRegistration,
  getDeviceId,
  getPinRegistration,
} from "./pinStorage";
import {
  clearBiometricRegistration,
  isBiometricEnabled,
  saveBiometricToken,
} from "./biometricStorage";

// A device uses one quick-login method at a time: turning one on turns the other off.

export type LoginMethodResult =
  | { success: true }
  | { success: false; message: string };

// Registers with the server, then stores the token behind the biometric prompt.
export const enableBiometricLogin = async (
  authToken: string
): Promise<LoginMethodResult> => {
  const deviceInfo = await buildDeviceInfo();
  const result = await registerBiometric(authToken, deviceInfo);
  if (!result.success) return result;

  try {
    await saveBiometricToken(result.biometricToken);
  } catch (error) {
    // Cancelled or failed prompt: the token never reached the phone, so drop it on the server too.
    console.warn("Biometric prompt not completed:", error);
    await clearBiometricRegistration();
    revokeBiometric(authToken, deviceInfo.deviceId);
    return {
      success: false,
      message: "Biometric login wasn't turned on. Please try again.",
    };
  }

  await removePinLogin(authToken);
  return { success: true };
};

export const disableBiometricLogin = async (
  authToken: string
): Promise<LoginMethodResult> => {
  const result = await revokeBiometric(authToken, await getDeviceId());
  if (!result.success) return result;

  await clearBiometricRegistration();
  return { success: true };
};

// Called once a PIN is set up. The token only exists on this phone, so clearing it here
// ends biometric login even if the server call fails.
export const removeBiometricLogin = async (authToken: string) => {
  if (!(await isBiometricEnabled())) return;

  await clearBiometricRegistration();
  const result = await revokeBiometric(authToken, await getDeviceId());
  if (!result.success) {
    console.warn("Biometric revoke after PIN setup failed:", result.message);
  }
};

// Only forgets the PIN once the server confirms; otherwise the server keeps the registration
// and blocks a later PIN setup on this device.
const removePinLogin = async (authToken: string) => {
  const registration = await getPinRegistration();
  if (!registration) return;

  const result = await revokePin(authToken, registration.deviceId);
  if (result.success) {
    await clearPinRegistration();
  } else {
    console.warn("PIN revoke after biometric setup failed:", result.message);
  }
};
