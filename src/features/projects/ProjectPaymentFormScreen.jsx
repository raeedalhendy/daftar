import React, { useCallback, useState } from "react";
import { View, StyleSheet, Pressable, TextInput, Alert, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import AppButton from "../../components/AppButton";
import { theme } from "../../theme/theme";

import { p_addPayment } from "./projects.repo";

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

export default function ProjectPaymentFormScreen({ navigation, route }) {
  const project_uuid = route?.params?.project_uuid;

  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("كاش");
  const [notes, setNotes] = useState("");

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

    p_addPayment({
      project_uuid,
      amount: a,
      method: method.trim() || null,
      notes: notes.trim() || null,
    });

    navigation.goBack();
  }, [project_uuid, amount, method, notes, navigation]);

  return (
    <Screen>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-forward" size={18} color={theme.colors.text} />
        </Pressable>

        <AppText bold style={{ fontSize: 18 }}>إضافة دفعة</AppText>

        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
        <Field label="المبلغ" value={amount} onChangeText={setAmount} placeholder="مثال: 500000" keyboardType="numeric" />
        <Field label="طريقة الدفع (اختياري)" value={method} onChangeText={setMethod} placeholder="كاش / تحويل..." />
        <Field label="ملاحظات (اختياري)" value={notes} onChangeText={setNotes} placeholder="تفاصيل..." multiline />

        <AppButton title="حفظ الدفعة" onPress={save} />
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
});
