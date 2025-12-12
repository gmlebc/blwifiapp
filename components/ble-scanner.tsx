import React, {useEffect, useRef, useState} from 'react';
import {View, Text, Button, FlatList, PermissionsAndroid, Platform, StyleSheet, Permission} from 'react-native';
import {BleManager, Device} from 'react-native-ble-plx';

export default function BLEScanner() {
  const [devices, setDevices] = useState<Device[]>([]);
  const managerRef = useRef<BleManager | null>(null);
  const scanningRef = useRef(false);

  useEffect(() => {
    managerRef.current = new BleManager();
    return () => {
      managerRef.current?.destroy();
      managerRef.current = null;
    };
  }, []);

  const requestPermissions = async () => {
    if (Platform.OS === 'android') {
      try {
        const res = await PermissionsAndroid.requestMultiple([
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          'android.permission.BLUETOOTH_SCAN',
          'android.permission.BLUETOOTH_CONNECT',
        ] as Permission[]);
        return res;
      } catch (e) {
        console.warn('Permission error', e);
      }
    }
    return {};
  };

  const startScan = async () => {
    await requestPermissions();
    setDevices([]);
    const manager = managerRef.current;
    if (!manager) return;
    if (scanningRef.current) return;
    scanningRef.current = true;

    manager.startDeviceScan(null, {allowDuplicates: false}, (error, device) => {
      if (error) {
        console.warn('BLE scan error', error);
        return;
      }
      if (device) {
        setDevices(prev => {
          if (prev.find(d => d.id === device.id)) return prev;
          return [...prev, device];
        });
      }
    });

    setTimeout(() => {
      manager.stopDeviceScan();
      scanningRef.current = false;
    }, 8000);
  };

  return (
    <View style={styles.container}>
      <Button title="Scan BLE devices" onPress={startScan} />
      <FlatList
        data={devices}
        keyExtractor={item => item.id}
        renderItem={({item}) => (
          <View style={styles.item}>
            <Text style={styles.name}>{item.name ?? 'Unknown'}</Text>
            <Text style={styles.id}>{item.id}</Text>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>No devices found</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {width: '100%', padding: 16},
  item: {paddingVertical: 10, borderBottomWidth: 1, borderColor: '#eee'},
  name: {fontWeight: '600'},
  id: {color: '#666', fontSize: 12},
  empty: {textAlign: 'center', marginTop: 12, color: '#666'},
});
