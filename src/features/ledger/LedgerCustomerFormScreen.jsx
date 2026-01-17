import React, { useMemo, useState } from "react";
import { View, StyleSheet, Pressable, Alert } from "react-native";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import AppInput from "../../components/AppInput";
import AppButton from "../../components/AppButton";
import { theme } from "../../theme/theme";

import { getLedgerCustomer, createLedgerCustomer, updateLedgerCustomer } from "./ledger.repo";

export default function LedgerCustomerFormScreen({ navigation, route }) {
  const mode = route?.params?.mode || "create";
  const uuid = route?.params?.uuid || null;

  const current = useMemo(() => (mode === "edit" && uuid ? getLedgerCustomer(uuid) : null), [mode, uuid]);

  const [name, setName] = useState(current?.name || "");
  const [phone, setPhone] = useState(current?.phone || "");
  const [address, setAddress] = useState(current?.address || "");
  const [notes, setNotes] = useState(current?.notes || "");

  const save = () => {
    if (!name.trim()) {
      Alert.alert("تنبيه", "أدخل اسم الزبون");
      return;
    }

    if (mode === "edit" && uuid) {
      updateLedgerCustomer(uuid, { name, phone, address, notes });
      Alert.alert("تم", "تم تحديث الزبون", [{ text: "OK", onPress: () => navigation.goBack() }]);
      return;
    }

    const newId = createLedgerCustomer({ name, phone, address, notes });
    Alert.alert("تم", "تم إضافة الزبون", [
      { text: "فتح الحساب", onPress: () => navigation.replace("LedgerCustomerAccount", { uuid: newId }) },
      { text: "رجوع", onPress: () => navigation.goBack() },
    ]);
  };

  return (
    <Screen>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <AppText bold>رجوع</AppText>
        </Pressable>
        <AppText bold style={{ fontSize: 18 }}>
          {mode === "edit" ? "تعديل زبون" : "إضافة زبون"}
        </AppText>
        <View style={{ width: 60 }} />
      </View>

      <Card>
        <AppInput label="الاسم" value={name} onChangeText={setName} placeholder="اسم الزبون" />
        <View style={{ height: 10 }} />
        <AppInput label="هاتف (اختياري)" value={phone} onChangeText={setPhone} placeholder="09xxxx" />
        <View style={{ height: 10 }} />
        <AppInput label="العنوان (اختياري)" value={address} onChangeText={setAddress} placeholder="..." />
        <View style={{ height: 10 }} />
        <AppInput label="ملاحظات (اختياري)" value={notes} onChangeText={setNotes} placeholder="..." />
        <View style={{ height: 12 }} />
        <AppButton title="حفظ" onPress={save} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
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
});
