
# NFC Reader Integration Guide

This guide details how to integrate the working NFC scanning functionality from this test project into your main React Native application. It includes specific version requirements, configuration steps, and code snippets to ensure a conflict-free integration.

## 1. Prerequisites (Strict Version Control)

The most critical factor for success is using stable, compatible versions of Expo and React Native. Do not use "bleeding edge" or Canary releases (e.g., Expo v54 / RN v0.81) as they cause C++ linker errors with native modules like NFC.

**Ensure your main project uses these versions (or newer *Stable* releases):**

-   **Expo SDK**: `~52.0.0`
-   **React Native**: `0.76.x` (e.g., `0.76.5`)

### Downgrade Command (If needed)
If your main project is on a newer, unstable version, downgrade dependencies:

```bash
npm install expo@~52.0.0 react-native@0.76.5
npx expo install --fix
```

## 2. Install Dependencies

Install the NFC manager and Haptics (used by Expo Router tabs):

```bash
npx expo install react-native-nfc-manager expo-haptics
```

**Required Versions:**
- `react-native-nfc-manager`: `^3.14.9`
- `expo-haptics`: `~14.0.0` (or matching your Expo SDK version)

## 3. Configuration (`app.json`)

You must configure Android permissions and proper plugins for the prebuild process. Open your `app.json` (or `app.config.js`) and ensure the `android` section and `plugins` array include the following:

### Android Permissions
Add `"android.permission.NFC"` to the `android.permissions` list.

### Plugins & Experiments
1.  Add the `react-native-nfc-manager` plugin with a permission message.
2.  **CRITICAL**: Ensure `"reactCompiler": false` in experiments (or remove it entirely), as it currently breaks bundling without extra Babel setup.

**Example `app.json` Integration:**

```json
{
  "expo": {
    "android": {
      "package": "com.yourname.app", // Ensure this is set!
      "permissions": [
        "android.permission.NFC"
      ]
    },
    "plugins": [
      [
        "react-native-nfc-manager",
        {
          "nfcPermission": "User, please allow NFC to scan your ID."
        }
      ],
      "expo-router" 
    ],
    "experiments": {
      "reactCompiler": false 
    }
  }
}
```

## 4. Code Integration

### The Scanner Component (`IDScanner`)
Copy the following logic into your desired screen (e.g., `app/(tabs)/index.tsx`).

**Key Implementation Details:**
1.  **Initialize in `useEffect`**: `NfcManager.start()` must be called inside a hook to avoid crashing during web bundling or hot reloading.
2.  **Tech Request**: Use `[NfcTech.MifareClassic, NfcTech.NfcA]` to detect MyKad and similar cards. `NfcTech.Mifare` is deprecated/invalid.

```tsx
import React, { useState, useEffect } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import NfcManager, { NfcTech } from 'react-native-nfc-manager';

export default function IDScanner() {
  const [cardId, setCardId] = useState<string | null>(null);

  // Initialize NFC module strictly within useEffect
  useEffect(() => {
    async function initNfc() {
      try {
        await NfcManager.start();
      } catch (e) {
        console.warn("NFC not supported or failed to start", e);
      }
    }
    initNfc();
  }, []);

  async function readNfc() {
    try {
      // Request specific technologies for MyKad (Mifare Classic / NfcA)
      await NfcManager.requestTechnology([NfcTech.MifareClassic, NfcTech.NfcA]);

      const tag = await NfcManager.getTag();
      const scannedID = tag?.id;

      if (scannedID) {
        setCardId(scannedID);
        Alert.alert("IC Detected!", `ID: ${scannedID}`);
        // TODO: Pass 'scannedID' to your MongoDB query function here
      }

    } catch (ex) {
      console.warn('Scan Aborted or Failed', ex);
      setCardId(null);
    } finally {
      // Always cancel the request to free up the NFC adapter
      NfcManager.cancelTechnologyRequest();
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>NFC ID Scanner</Text>
      
      <View style={styles.card}>
        <Text style={styles.label}>Tap MyKad to Scan</Text>
        {cardId ? (
          <Text style={styles.success}>ID: {cardId}</Text>
        ) : (
          <Text style={styles.waiting}>Waiting for tap...</Text>
        )}
      </View>
      
      <TouchableOpacity onPress={readNfc} style={styles.button}>
        <Text style={styles.btnText}>Activate Reader</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f5f5f5' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20 },
  card: { padding: 30, backgroundColor: 'white', borderRadius: 12, elevation: 5, marginBottom: 20 },
  label: { fontSize: 16, color: '#333', marginBottom: 10 },
  success: { color: 'green', fontWeight: 'bold', fontSize: 18 },
  waiting: { color: '#999', fontStyle: 'italic' },
  button: { backgroundColor: '#007AFF', padding: 15, borderRadius: 8 },
  btnText: { color: 'white', fontWeight: 'bold' }
});
```

## 5. Build Instructions

When moving to the new project, you cannot use Expo Go for NFC. You must build a **Development Client**.

1.  **Clean Run**:
    ```bash
    # Removes old Android folder to ensure clean config generation
    rm -rf android 
    npx expo run:android
    ```

2.  **Troubleshooting Build Failures**:
    *   **NDK Errors**: If you see C++ errors, ensure you are NOT using `ndkVersion` overrides in `build.gradle` unless absolutely necessary. The standard Expo 52 setup handles this automatically (NDK 26).
    *   **React Compiler**: If you see bundling errors about `babel-plugin-react-compiler`, double-check that `"reactCompiler": false` is set in `app.json`.

## Summary Checklist
- [ ] Dependencies: Expo ~52, RN 0.76
- [ ] app.json: `android.permission.NFC` added
- [ ] app.json: `react-native-nfc-manager` plugin added
- [ ] app.json: `reactCompiler` disabled
- [ ] Code: `NfcManager.start()` inside `useEffect` logic
- [ ] Build: Ran `npx expo run:android` (Dev Client)

## 6. Troubleshooting Reference & Lessons Learned

This section documents the specific errors encountered during the test implementation and how they were resolved. Use this if you encounter similar issues in your main project.

### Error 1: C++ Linker / NDK Mismatch
**Symptom:** Build fails with `undefined symbol: std::__ndk1...` or `[CXX1104] NDK from ndk.dir... disagrees with android.ndkVersion`.
**Cause:** The project was using **unstable versions** (Expo 54 / RN 0.81) which forced the use of **NDK 27**. However, native modules like `react-native-nfc-manager` and `react-native-screens` are built for **NDK 26** (used by Stable Expo 52).
**Fix:** 
1.  Downgraded `expo` to `~52.0.0` and `react-native` to `0.76.x`.
2.  Removed manual `ndkVersion` overrides from `build.gradle`.
3.  Let the standard Expo plugin manage the NDK version automatically.

### Error 2: React Compiler / Babel Bundle Failure
**Symptom:** App builds successfully but shows a Red Box error on launch: `The babel-plugin-react-compiler must be installed before you can use React Compiler`.
**Cause:** The `app.json` file had `"experiments": { "reactCompiler": true }` enabled. This feature is experimental and requires extra Babel configuration (`babel-plugin-react-compiler`), which was missing after the downgrade.
**Fix:** 
1.  In `app.json`, set `"reactCompiler": false` or remove the line entirely.
2.  Clear the bundler cache: `npx expo start --clear`.

### Error 3: Gradle Plugin Resolution (`com.facebook.react.settings` not found)
**Symptom:** Build fails instantly with `Plugin [id: 'com.facebook.react.settings'] was not found`.
**Cause:** The `android/settings.gradle` file contained old configuration logic from the unstable Expo 54 version, which didn't match the folder structure of Expo 52.
**Fix:** 
1.  Ran `npx expo prebuild --platform android --clean`.
2.  This deleted the stale `android` folder and regenerated it from scratch using the correct stable templates.
