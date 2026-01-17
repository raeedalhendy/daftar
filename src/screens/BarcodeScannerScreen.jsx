import React, { useEffect, useState, useCallback, useMemo } from "react";
import { View, StyleSheet, Pressable, Alert } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";

import Screen from "../components/Screen";
import AppText from "../components/AppText";
import { theme } from "../theme/theme";

export default function BarcodeScannerScreen({ navigation, route }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);

  // ✅ target route
  const targetTab = route?.params?.targetTab || "ItemsTab";
  const targetScreen = route?.params?.targetScreen || "ItemForm";
  const passthrough = useMemo(() => route?.params?.passthrough || {}, [route?.params?.passthrough]);

  useEffect(() => {
    if (!permission) return;
    if (!permission.granted) requestPermission();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [permission]);

  const goToTarget = useCallback(
    (code) => {
      // ✅ Try navigate to nested screen
      try {
        navigation.navigate(targetTab, {
          screen: targetScreen,
          params: {
            ...(passthrough || {}),
            scanned_barcode: code,
          },
        });
      } catch (e) {
        // fallback
        try {
          navigation.goBack();
        } catch {}
      }
    },
    [navigation, passthrough, targetTab, targetScreen]
  );

  const handleBarCodeScanned = useCallback(
    ({ data }) => {
      if (scanned) return;

      const code = String(data || "").trim();
      if (!code) {
        Alert.alert("تنبيه", "لم يتم قراءة باركود");
        return;
      }

      setScanned(true);
      goToTarget(code);
    },
    [scanned, goToTarget]
  );

  if (!permission) {
    return (
      <Screen style={{ justifyContent: "center", alignItems: "center" }}>
        <AppText>...تحميل</AppText>
      </Screen>
    );
  }

  if (!permission.granted) {
    return (
      <Screen style={{ justifyContent: "center" }}>
        <View style={{ gap: 12 }}>
          <AppText bold style={{ fontSize: 18, textAlign: "center" }}>
            نحتاج صلاحية الكاميرا
          </AppText>

          <Pressable onPress={requestPermission} style={styles.btn}>
            <AppText bold style={{ color: "#fff" }}>السماح بالكاميرا</AppText>
          </Pressable>

          <Pressable onPress={() => navigation.goBack()} style={styles.btnOutline}>
            <AppText bold>رجوع</AppText>
          </Pressable>
        </View>
      </Screen>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      <CameraView
        style={{ flex: 1 }}
        barcodeScannerSettings={{
          barcodeTypes: ["ean13", "ean8", "code128", "code39", "upc_a", "upc_e", "qr"],
        }}
        onBarcodeScanned={handleBarCodeScanned}
      />

      <View style={styles.overlayTop}>
        <AppText bold style={{ color: "#fff", fontSize: 16 }}>
          وجّه الكاميرا على الباركود
        </AppText>
      </View>

      <View style={styles.overlayBottom}>
        <Pressable onPress={() => navigation.goBack()} style={styles.btnSmall}>
          <AppText bold style={{ color: "#fff" }}>إغلاق</AppText>
        </Pressable>

        {scanned && (
          <Pressable onPress={() => setScanned(false)} style={styles.btnSmallOutline}>
            <AppText bold style={{ color: "#fff" }}>مسح مرة ثانية</AppText>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlayTop: {
    position: "absolute",
    top: 60,
    left: 16,
    right: 16,
    alignItems: "center",
  },
  overlayBottom: {
    position: "absolute",
    bottom: 30,
    left: 16,
    right: 16,
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
  },
  btn: {
    backgroundColor: theme.colors.primary,
    height: 52,
    borderRadius: theme.radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  btnOutline: {
    height: 52,
    borderRadius: theme.radius.md,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
  },
  btnSmall: {
    backgroundColor: theme.colors.primary,
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  btnSmallOutline: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.5)",
  },
});
