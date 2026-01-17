import React, { useCallback, useEffect, useMemo, useState } from "react";
import { View, StyleSheet, Pressable, TextInput, Alert, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import AppButton from "../../components/AppButton";
import { theme } from "../../theme/theme";

import { getPlan } from "../../utils/entitlements";
import { p_createProject, p_getProject, p_updateProject } from "./projects.repo";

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

export default function ProjectFormScreen({ navigation, route }) {
  const uuid = route?.params?.uuid || null;

  const plan = useMemo(getPlan, []);
  const isPro = String(plan || "").toUpperCase() === "PRO";

  const [title, setTitle] = useState("");
  const [client, setClient] = useState("");
  const [location, setLocation] = useState("");
  const [budget, setBudget] = useState(""); // PRO (اختياري)
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!uuid) return;
    const row = p_getProject(uuid);
    if (!row) return;

    setTitle(row.title || "");
    setClient(row.client_name || "");
    setLocation(row.location || "");
    setBudget(row.budget != null ? String(row.budget) : "");
    setNotes(row.notes || "");
  }, [uuid]);

  const save = useCallback(() => {
    if (!title.trim()) {
      Alert.alert("تنبيه", "اسم المشروع مطلوب");
      return;
    }

    const payload = {
      title: title.trim(),
      client_name: client.trim() || null,
      location: location.trim() || null,
      notes: notes.trim() || null,
    };

    // budget نعتبرها PRO
    if (isPro && budget.trim() !== "") {
      const b = Number(budget);
      payload.budget = Number.isFinite(b) ? b : null;
    } else {
      payload.budget = null;
    }

    if (uuid) {
      p_updateProject(uuid, payload);
    } else {
      const newId = p_createProject(payload);
      // بعد الإنشاء: افتح التفاصيل مباشرة
      navigation.replace("ProjectDetails", { uuid: newId });
      return;
    }

    navigation.goBack();
  }, [title, client, location, notes, budget, isPro, uuid, navigation]);

  return (
    <Screen>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-forward" size={18} color={theme.colors.text} />
        </Pressable>

        <AppText bold style={{ fontSize: 18 }}>
          {uuid ? "تعديل مشروع" : "إضافة مشروع"}
        </AppText>

        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
        <Field label="اسم المشروع / الشقة" value={title} onChangeText={setTitle} placeholder="مثال: شقة أبو أحمد" />
        <Field label="اسم العميل (اختياري)" value={client} onChangeText={setClient} placeholder="مثال: أبو أحمد" />
        <Field label="الموقع (اختياري)" value={location} onChangeText={setLocation} placeholder="مثال: جرمانا - بناء رقم 12" />

        <View style={{ marginBottom: 10 }}>
          <AppText bold style={{ marginBottom: 6 }}>
            الميزانية (PRO - اختياري)
          </AppText>

          <Card style={styles.inputCard}>
            <TextInput
              value={budget}
              onChangeText={setBudget}
              placeholder={isPro ? "مثال: 2500000" : "متاح في Pro"}
              placeholderTextColor={theme.colors.muted}
              keyboardType="numeric"
              editable={isPro}
              style={[styles.input, !isPro && { opacity: 0.6 }]}
            />
          </Card>

          {!isPro && (
            <AppText style={{ color: theme.colors.muted, marginTop: 6 }}>
              فعّل Pro لتخزين ميزانية المشروع.
            </AppText>
          )}
        </View>

        <Field
          label="ملاحظات (اختياري)"
          value={notes}
          onChangeText={setNotes}
          placeholder="أي تفاصيل عن المشروع..."
          multiline
        />

        <AppButton title="حفظ" onPress={save} />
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
