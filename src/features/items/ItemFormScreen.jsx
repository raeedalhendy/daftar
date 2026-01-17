import React, { useMemo, useState, useEffect, useCallback } from "react";
import { View, StyleSheet, Pressable, Alert, ScrollView } from "react-native";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import AppInput from "../../components/AppInput";
import AppButton from "../../components/AppButton";
import ProLock from "../../components/ProLock";

import { theme } from "../../theme/theme";
import { getPlan, entitlements } from "../../utils/entitlements";

import { createItem, getItem, updateItem, getItemByBarcode } from "./items.repo";

function toNum(x) {
  const v = Number(String(x ?? "").replace(",", "."));
  return Number.isFinite(v) ? v : null;
}

export default function ItemFormScreen({ navigation, route }) {
  const mode = route?.params?.mode ?? "create"; // create | edit
  const uuid = route?.params?.uuid ?? null;

  // ✅ plan/caps
  const plan = useMemo(getPlan, []);
  const caps = useMemo(() => entitlements(plan), [plan]);

  const existing = useMemo(() => (mode === "edit" && uuid ? getItem(uuid) : null), [mode, uuid]);

  const [name, setName] = useState("");
  const [priceRetail, setPriceRetail] = useState("");
  const [priceWholesale, setPriceWholesale] = useState("");
  const [cost, setCost] = useState("");
  const [qty, setQty] = useState("0");
  const [barcode, setBarcode] = useState(route?.params?.barcode ?? ""); // ✅ initial
  const [notes, setNotes] = useState("");

  // ✅ load existing
  useEffect(() => {
    if (!existing) return;

    setName(existing.name ?? "");
    setPriceRetail(existing.price_retail != null ? String(existing.price_retail) : "");
    setPriceWholesale(existing.price_wholesale != null ? String(existing.price_wholesale) : "");
    setCost(existing.cost != null ? String(existing.cost) : "");
    setQty(existing.qty != null ? String(existing.qty) : "0");
    setBarcode(existing.barcode ?? "");
    setNotes(existing.notes ?? "");
  }, [existing]);

  // ✅ receive scanned barcode
  useEffect(() => {
    const scanned = route?.params?.scanned_barcode;
    if (!scanned) return;

    const code = String(scanned).trim();
    navigation.setParams({ scanned_barcode: undefined });

    if (!code) return;

    // إذا عم ننشئ منتج جديد وباركوده موجود لمنتج ثاني: ننبّه ونفتح تعديل الموجود
    if (mode === "create") {
      const found = getItemByBarcode(code);
      if (found?.uuid) {
        Alert.alert("موجود مسبقاً", "هذا الباركود مرتبط بمنتج موجود. سيتم فتح التعديل.", [
          {
            text: "OK",
            onPress: () => navigation.replace("ItemForm", { mode: "edit", uuid: found.uuid }),
          },
        ]);
        return;
      }
    }

    setBarcode(code);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route?.params?.scanned_barcode]);

  const scanBarcode = useCallback(() => {
    if (!caps.canBarcode) return;

    navigation.navigate("DistributorBarcodeScanner", {
  targetTab: "ItemsTab",
  targetScreen: "ItemForm",
  passthrough: { mode, uuid }, // حتى يرجع لنفس الفورم
});
  }, [caps.canBarcode, navigation, mode, uuid]);

  const onSave = useCallback(() => {
    const n = name.trim();
    if (!n) {
      Alert.alert("تنبيه", "اكتب اسم المنتج");
      return;
    }

    const r = toNum(priceRetail);
    const w = toNum(priceWholesale);
    const c = toNum(cost);
    const qn = toNum(qty);
    if (qn != null && qn < 0) {
      Alert.alert("تنبيه", "الكمية لا يمكن أن تكون سالبة");
      return;
    }

    const b = barcode.trim() || null;

    // ✅ منع تكرار الباركود على منتجين مختلفين
    if (b) {
      const found = getItemByBarcode(b);
      if (found?.uuid && (mode === "create" || found.uuid !== uuid)) {
        Alert.alert("باركود مكرر", "هذا الباركود مستخدم لمنتج آخر.");
        return;
      }
    }

    const payload = {
      name: n,
      price_retail: r,
      price_wholesale: w,
      cost: c,
      qty: qn ?? 0,
      barcode: b,
      notes: notes.trim() || null,
    };

    if (mode === "edit") {
      if (!uuid) {
        Alert.alert("خطأ", "uuid غير موجود للتعديل");
        return;
      }
      updateItem(uuid, payload);
      Alert.alert("تم", "تم تحديث المنتج", [{ text: "OK", onPress: () => navigation.goBack() }]);
      return;
    }

    createItem(payload);
    Alert.alert("تم", "تم إضافة المنتج", [{ text: "OK", onPress: () => navigation.goBack() }]);
  }, [mode, uuid, name, priceRetail, priceWholesale, cost, qty, barcode, notes, navigation]);

  return (
    <Screen>
      {/* Top bar */}
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <AppText bold>رجوع</AppText>
        </Pressable>

        <AppText bold style={{ fontSize: 18 }}>
          {mode === "edit" ? "تعديل منتج" : "إضافة منتج"}
        </AppText>

        <View style={{ width: 60 }} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <Card>
          <AppInput label="اسم المنتج" value={name} onChangeText={setName} placeholder="مثال: سكر 1kg" />

          <View style={{ height: 10 }} />

          <View style={styles.twoCols}>
            <View style={{ flex: 1 }}>
              <AppInput
                label="سعر تجزئة"
                value={priceRetail}
                onChangeText={setPriceRetail}
                placeholder="مثال: 15000"
                keyboardType="numeric"
              />
            </View>
            <View style={{ flex: 1 }}>
              <AppInput
                label="سعر جملة"
                value={priceWholesale}
                onChangeText={setPriceWholesale}
                placeholder="مثال: 14000"
                keyboardType="numeric"
              />
            </View>
          </View>

          <View style={{ height: 10 }} />

          <View style={styles.twoCols}>
            <View style={{ flex: 1 }}>
              <AppInput
                label="التكلفة (اختياري)"
                value={cost}
                onChangeText={setCost}
                placeholder="مثال: 12000"
                keyboardType="numeric"
              />
            </View>

            <View style={{ flex: 1 }}>
              <AppInput
                label="الكمية بالمخزون"
                value={qty}
                onChangeText={setQty}
                placeholder="مثال: 50"
                keyboardType="numeric"
              />
            </View>
          </View>

          <View style={{ height: 10 }} />

          {/* ✅ Barcode row: input + scan button */}
          <View style={styles.barcodeRow}>
            <View style={{ flex: 1 }}>
              <AppInput
                label="الباركود (اختياري)"
                value={barcode}
                onChangeText={setBarcode}
                placeholder="امسح أو اكتب الباركود"
              />
            </View>

            <View style={{ width: 10 }} />

            {caps.canBarcode ? (
              <Pressable onPress={scanBarcode} style={styles.scanBtn}>
                <AppText bold style={{ color: "#fff" }}>مسح</AppText>
              </Pressable>
            ) : (
              <View style={{ width: 88 }}>
                <ProLock
                  title="Pro"
                  subtitle="مسح باركود"
                />
              </View>
            )}
          </View>

          <View style={{ height: 10 }} />

          <AppInput
            label="ملاحظات (اختياري)"
            value={notes}
            onChangeText={setNotes}
            placeholder="أي ملاحظة..."
          />
        </Card>
      </ScrollView>

      <View style={styles.bottomBar}>
        <AppButton title={mode === "edit" ? "حفظ التعديل" : "إضافة المنتج"} onPress={onSave} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  backBtn: {
    width: 60,
    height: 40,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  twoCols: { flexDirection: "row-reverse", gap: 10 },

  barcodeRow: {
    flexDirection: "row-reverse",
    alignItems: "flex-end",
  },
  scanBtn: {
    width: 88,
    height: 52,
    borderRadius: 14,
    backgroundColor: theme.colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },

  bottomBar: { position: "absolute", left: 16, right: 16, bottom: 16 },
});
