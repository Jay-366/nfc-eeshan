
import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import NfcManager, { NfcTech } from 'react-native-nfc-manager';

// 1. Pre-warm the NFC module
// NfcManager.start();

export default function IDScanner() {
  const [cardId, setCardId] = useState<string | null>(null);

  React.useEffect(() => {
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
      // 2. Request the phone to look for a specific tag technology
      await NfcManager.requestTechnology([NfcTech.MifareClassic, NfcTech.NfcA]);

      // 3. Get the tag details
      const tag = await NfcManager.getTag();

      // 4. Extract the ID (UID)
      const scannedID = tag?.id;

      if (scannedID) {
        setCardId(scannedID);
        Alert.alert("IC Detected!", `ID: ${scannedID}`);
        // TODO: Call your MongoDB function here with scannedID!
      }

    } catch (ex) {
      console.warn('Oops!', ex);
      setCardId(null);
    } finally {
      // 5. Always clean up and stop scanning
      NfcManager.cancelTechnologyRequest();
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Subsidy Dashboard</Text>

      <View style={styles.card}>
        <Text style={styles.label}>Tap MyKad to Login</Text>
        {cardId ? (
          <Text style={styles.success}>Card Found: {cardId}</Text>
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
  success: { color: 'green', fontWeight: 'bold' },
  waiting: { color: '#999', fontStyle: 'italic' },
  button: { backgroundColor: '#007AFF', padding: 15, borderRadius: 8 },
  btnText: { color: 'white', fontWeight: 'bold' }
});
