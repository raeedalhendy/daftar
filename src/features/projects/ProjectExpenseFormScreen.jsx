import React, { useCallback, useMemo, useState } from "react";
import { View, StyleSheet, Pressable, TextInput, Alert, ScrollView, Image } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import AppButton from "../../components/AppButton";
import ProLock from "../../components/ProLock";
import { theme } from "../../theme/theme";

import { getPlan } from "../../utils/entitlements";
import { p_addExpense } from "./projects.repo";

function Field({ label, value, onChangeText, placeholder, keyboardType = "default", multiline }) {
  return (
    <View style={{ marginBottom: 10 }}>
      <AppText bold style={{ marginBottom: 6 }}>
        {label}
      </AppText>
      <Card style={styles.inputCard}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.muted}
          keyboardType={keyboardType}
          multiline={!!multiline}
          style={[styles.input, multiline && { minHeight: 90, textAlignVertical: "top" }]}
        />
      </Card>
    </View>
  );
}

async function ensureDirAsync(dirUri) {
  const info = await FileSystem.getInfoAsync(dirUri);
  if (!info.exists) await FileSystem.makeDirectoryAsync(dirUri, { intermediates: true });
}

async function copyReceiptToAppStorageAsync(originalUri) {
  const receiptsDir = FileSystem.documentDirectory + "receipts/";
  await ensureDirAsync(receiptsDir);

  const ext = (originalUri.split(".").pop() || "jpg").split("?")[0];
  const fileName = `r_${Date.now()}_${Math.random().toString(16).slice(2)}.${ext}`;
  const destUri = receiptsDir + fileName;

  await FileSystem.copyAsync({ from: originalUri, to: destUri });
  return destUri;
}

export default function ProjectExpenseFormScreen({ navigation, route }) {
  const project_uuid = route?.params?.project_uuid;

  const plan = useMemo(getPlan, []);
  const isPro = String(plan || "").toUpperCase() === "PRO";

  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [vendor, setVendor] = useState("");
  const [notes, setNotes] = useState("");

  const [receiptUri, setReceiptUri] = useState(null); // ✅ stored uri (PRO)

  const pickReceipt = useCallback(async () => {
    if (!isPro) return;

    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("صلاحيات", "يرجى السماح بالوصول للصور لاختيار فاتورة.");
      return;
    }

    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: true,
    });

    if (res.canceled) return;

    const picked = res.assets?.[0]?.uri;
    if (!picked) return;

    try {
      const saved = await copyReceiptToAppStorageAsync(picked);
      setReceiptUri(saved);
    } catch (e) {
      Alert.alert("خطأ", "فشل حفظ الصورة داخل التطبيق.");
    }
  }, [isPro]);

  const removeReceipt = useCallback(async () => {
    if (!receiptUri) return;
    try {
      await FileSystem.deleteAsync(receiptUri, { idempotent: true });
    } catch {}
    setReceiptUri(null);
  }, [receiptUri]);

  const save = useCallback(() => {
    const a = Number(amount);

    if (!project_uuid) {
      Alert.alert("خطأ", "project_uuid غير موجود");
      return;
    }
    if (!Number.isFinite(a) || a <= 0) {
      Alert.alert("تنبيه", "أدخل مبلغ صحيح");
      return;
    }

    p_addExpense({
      project_uuid,
      amount: a,
      category: category.trim() || null,
      vendor_name: vendor.trim() || null,
      notes: notes.trim() || null,
      receipt_uri: isPro ? receiptUri : null,
    });

    navigation.goBack();
  }, [project_uuid, amount, category, vendor, notes, receiptUri, isPro, navigation]);

  return (
    <Screen>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-forward" size={18} color={theme.colors.text} />
        </Pressable>

        <AppText bold style={{ fontSize: 18 }}>إضافة مصروف</AppText>

        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
        <Field label="المبلغ" value={amount} onChangeText={setAmount} placeholder="مثال: 150000" keyboardType="numeric" />
        <Field label="التصنيف (اختياري)" value={category} onChangeText={setCategory} placeholder="مواد / أجور / نقل..." />
        <Field label="المورد/العامل (اختياري)" value={vendor} onChangeText={setVendor} placeholder="مثال: أبو علي" />
        <Field label="ملاحظات (اختياري)" value={notes} onChangeText={setNotes} placeholder="تفاصيل..." multiline />

        <View style={{ height: 6 }} />

        {isPro ? (
          <Card style={styles.proBox}>
            <View style={styles.proRow}>
              <View style={styles.proIcon}>
                <MaterialCommunityIcons name="file-image" size={18} color="#fff" />
              </View>
              <View style={{ flex: 1 }}>
                <AppText bold>صورة فاتورة (PRO)</AppText>
                <AppText style={{ color: theme.colors.muted, marginTop: 4 }}>
                  يتم حفظ الصورة داخل التطبيق (Offline).
                </AppText>
              </View>
            </View>

            <View style={{ height: 10 }} />

            {!receiptUri ? (
              <AppButton title="اختيار صورة فاتورة" onPress={pickReceipt} />
            ) : (
              <>
                <Image source={{ uri: receiptUri }} style={styles.preview} />
                <View style={{ height: 10 }} />
                <AppButton title="حذف الصورة" onPress={removeReceipt} />
              </>
            )}
          </Card>
        ) : (
          <ProLock title="صورة فاتورة (Pro)" subtitle="فعّل Pro لإرفاق صورة الفاتورة مع المصروف." />
        )}

        <View style={{ height: 12 }} />
        <AppButton title="حفظ المصروف" onPress={save} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
    direction: "rtl",
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  inputCard: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  input: {
    fontSize: 16,
    color: theme.colors.text,
    textAlign: "right",
  },
  proBox: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 12,
  },
  proRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
  },
  proIcon: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: theme.colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  preview: {
    width: "100%",
    height: 220,
    borderRadius: 14,
    backgroundColor: theme.colors.card,
  },
});
