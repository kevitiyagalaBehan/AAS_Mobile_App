# Biometric login: API spec

Status: draft for backend review
Applies to: the Android app now. The iOS app can use the same endpoints later.

## Summary

Users can log in with a strong biometric (fingerprint, or 3D face unlock on phones that have it) instead of typing a password or PIN. The phone checks the biometric locally. It never sends biometric data to the server.

What the server sees is a **biometric token**: a random secret it issues to one user on one device. The app stores it in the Android Keystore, and it can only be read after a successful strong biometric check. Presenting a valid token logs the user in.

Biometric login is a separate login method, independent of PIN login. A device can have biometric login, PIN login, both or neither. Turning PIN login on or off, changing the PIN, or a PIN lockout has no effect on biometric login. If the biometric check fails or is cancelled, the app falls back to the username and password screen.

All three endpoints follow the existing `/mobile-auth/*` conventions: `POST`, JSON body, the same `deviceInfo` object, and a `success` flag in the reply.

## Endpoints

### 1. `POST /mobile-auth/register-biometric`

Turns on biometric login for this device. Called after any successful login (password, PIN or biometric), from the prompt shown after login or from the side menu.

Auth: `Authorization: Bearer <authToken>`

Request:

```json
{
  "deviceInfo": {
    "deviceId": "uuid",
    "platform": "android",
    "osVersion": "14",
    "deviceModel": "samsung SM-S918B",
    "appVersion": "1.1.6",
    "buildNumber": "42",
    "pushToken": "ExponentPushToken[...] | null"
  }
}
```

Success:

```json
{ "success": true, "biometric_token": "<opaque string>" }
```

Failure:

```json
{ "success": false, "message": "Unable to turn on biometric login. Please try again." }
```

Server rules:

- No PIN registration is required. Any valid bearer token for an active user may register.
- Each device has at most one active biometric registration. Registering again replaces the old token, and the old token stops working straight away.
- Generate at least 256 bits of cryptographically random data. Store only a hash (for example SHA-256), as you would for the PIN device token.

### 2. `POST /mobile-auth/biometric-login`

Logs in with the biometric token. No bearer token.

Request:

```json
{
  "biometricToken": "<opaque string>",
  "deviceInfo": { "...same shape as above..." }
}
```

Success: **the same login fields and `practice` as a successful `pin-login`**, so the app can reuse its parsing. Do not include `device_token`: that belongs to PIN login, and biometric login must not touch it.

```json
{ "success": true, "...login fields as pin-login...": "", "practice": { } }
```

Failure: the app deletes its stored token, stops offering biometrics on this device and shows the username and password screen.

```json
{
  "success": false,
  "biometric_disabled": true,
  "biometric_disabled_code": "revoked",
  "message": "Biometric login is no longer available on this device. Please log in with your password."
}
```

Suggested `biometric_disabled_code` values (the app treats unknown codes generically):

| Code | When |
| --- | --- |
| `invalid_token` | The token is unknown, replaced or malformed |
| `device_mismatch` | `deviceInfo.deviceId` is not the device the token was issued to |
| `revoked` | The user or an admin turned biometric login off |
| `expired` | The registration has passed its expiry, if you set one |
| `user_inactive` | The user account is inactive |

Server rules:

- Look up the token by its hash and check it belongs to `deviceInfo.deviceId`.
- **Do not check the device's PIN registration.** Biometric login works whether PIN login is on, off, locked or expired.
- No attempt counter is needed. Failed fingerprint or face attempts never reach the server, because Android handles its own lockout. Every request the server receives has either a valid token or an invalid one.
- Record the login with an authentication method of `biometric`, so it can be told apart from PIN and password logins in the audit trail.
- **Do not rotate the biometric token in this reply.** On Android, every write to biometric-protected storage triggers another fingerprint or face prompt, so rotating on each login would prompt the user twice. To limit token lifetime, use an expiry (`expired`) instead. The user then re-registers with one prompt.

### 3. `POST /mobile-auth/revoke-biometric`

Turns off biometric login for a device. Called from the side menu.

Auth: `Authorization: Bearer <authToken>`

Request:

```json
{ "deviceId": "uuid" }
```

Reply:

```json
{ "success": true }
```

or

```json
{ "success": false, "message": "..." }
```

The call is idempotent: revoking when nothing is registered still returns `success: true`.

## Lifecycle rules (server side)

A biometric registration must be invalidated whenever any of these happen:

- The user's password changes or the account becomes inactive.
- An admin disables mobile access for the user or device.
- `revoke-biometric` is called.

PIN events (`revoke-pin`, `register-pin`, PIN lockout, PIN expiry) must **not** affect a biometric registration, and biometric events must not affect a PIN registration.

A normal logout does **not** revoke it. The registration is what lets the user log back in quickly after logging out. PIN login works the same way today.

## What the app does (for context)

- Biometrics are offered only if the phone has a **Class 3 (strong)** biometric enrolled. Camera-based (Class 2) face unlock is deliberately not supported.
- When the app opens on a device with biometric login on, it shows the biometric prompt first. If the user cancels or the check fails, the app shows the username and password screen. Devices with only PIN login see the PIN screen, as today.
- The token is stored in the Android Keystore with user authentication required. If the user enrolls a new fingerprint or face, Android permanently invalidates the key. The app then deletes its copy, shows the username and password screen, and offers to turn biometrics on again after login. The server just sees a fresh `register-biometric` call.
- On any `biometric_disabled` reply, the app deletes its stored token and shows the username and password screen.

## Open questions for backend

1. Should biometric registrations expire? If so, after how long?
2. Do the suggested `biometric_disabled_code` values fit your existing status model?
