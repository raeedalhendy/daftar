import React, { useEffect, useMemo, useState } from "react";
import { View, StyleSheet, Alert, Pressable } from "react-native";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import AppInput from "../../components/AppInput";
import AppButton from "../../components/AppButton";

import { createCustomer, getCustomer, updateCustomer } from "./customers.repo";
import { theme } from "../../theme/theme";

export default function CustomerFormScreen({ navigation, route }) {
  const mode = route?.params?.mode || "create";
  const uuid = route?.params?.uuid;

  const isEdit = mode === "edit";

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (isEdit && uuid) {
      const c = getCustomer(uuid);
      if (c) {
        setName(c.name || "");
        setPhone(c.phone || "");
        setAddress(c.address || "");
        setNotes(c.notes || "");
      }
    }
  }, [isEdit, uuid]);

  const canSave = useMemo(() => name.trim().length >= 2, [name]);

  const onSave = () => {
    if (!canSave) {
      Alert.alert("تنبيه", "اسم الزبون لازم يكون واضح");
      return;
    }

    if (isEdit) {
      updateCustomer(uuid, { name: name.trim(), phone, address, notes });
    } else {
      createCustomer({ name: name.trim(), phone, address, notes });
    }

    navigation.goBack();
  };

  return (
    <Screen>
      {/* Top bar */}
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <AppText bold>رجوع</AppText>
        </Pressable>
        <AppText bold style={styles.topTitle}>
          {isEdit ? "تعديل زبون" : "إضافة زبون"}
        </AppText>
        <View style={{ width: 60 }} />
      </View>

      <Card>
        <AppInput label="اسم الزبون" value={name} onChangeText={setName} placeholder="مثال: بقالية الشام" />
        <View style={styles.gap} />

        <AppInput
          label="رقم الهاتف"
          value={phone}
          onChangeText={setPhone}
          placeholder="09xxxxxxxx"
          keyboardType="phone-pad"
        />
        <View style={styles.gap} />

        <AppInput label="العنوان" value={address} onChangeText={setAddress} placeholder="المدينة - الحي" />
        <View style={styles.gap} />

        <AppInput label="ملاحظات" value={notes} onChangeText={setNotes} placeholder="مثال: يفضّل الدفع أسبوعياً" />
      </Card>

      <View style={styles.footer}>
        <AppButton title={isEdit ? "حفظ التعديل" : "إضافة"} onPress={onSave} disabled={!canSave} />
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
  topTitle: {
    fontSize: 18,
  },
  gap: {
    height: 10,
  },
  footer: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 16,
  },
});
