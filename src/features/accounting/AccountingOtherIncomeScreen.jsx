import React, { useMemo, useState, useCallback } from "react";
import { View, StyleSheet, Pressable, FlatList, Modal, Alert,ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import AppButton from "../../components/AppButton";
import AppInput from "../../components/AppInput";
import ProLock from "../../components/ProLock";
import { theme } from "../../theme/theme";
import { getPlan } from "../../utils/entitlements";

import {
  createOtherIncome,
  listOtherIncome,
  softDeleteOtherIncome,
  sumOtherIncome,
  topOtherIncomeCategories,
  getRangePreset,
} from "./accountingIncome.repo";

function fmt(n) {
  const x = Number(n ?? 0);
  return Number.isFinite(x) ? x.toLocaleString() : "0";
}

function Pill({ active, title, onPress }) {
  return (
    <Pressable onPress={onPress} style={[styles.pill, active && styles.pillActive]}>
      <AppText bold style={[styles.pillText, active && styles.pillTextActive]}>{title}</AppText>
    </Pressable>
  );
}

export default function AccountingOtherIncomeScreen({ navigation }) {
  const plan = useMemo(getPlan, []);
  const isPro = String(plan || "").toUpperCase() === "PRO";

  const [refresh, setRefresh] = useState(0);

  // add form
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [category, setCategory] = useState("خدمات"); // PRO

  // filters (PRO)
  const [preset, setPreset] = useState(isPro ? "THIS_MONTH" : "LAST_30");
  const [q, setQ] = useState("");

  const [customModal, setCustomModal] = useState(false);
  const [fromDate, setFromDate] = useState(""); // YYYY-MM-DD
  const [toDate, setToDate] = useState("");     // YYYY-MM-DD

  const range = useMemo(() => {
    if (!isPro) return getRangePreset("LAST_30");

    if (preset !== "CUSTOM") return getRangePreset(preset);

    const f = String(fromDate || "").trim();
    const t = String(toDate || "").trim();
    if (!f || !t) return { fromISO: null, toISO: null, label: "مخصص" };

    const from = new Date(`${f}T00:00:00.000Z`);
    const to = new Date(`${t}T23:59:59.999Z`);
    if (!Number.isFinite(from.getTime()) || !Number.isFinite(to.getTime())) {
      return { fromISO: null, toISO: null, label: "مخصص" };
    }
    return { fromISO: from.toISOString(), toISO: to.toISOString(), label: `مخصص: ${f} → ${t}` };
  }, [preset, isPro, fromDate, toDate]);

  const data = useMemo(
    () =>
      listOtherIncome({
        limit: 300,
        q: isPro ? q : "", // search PRO only
        fromISO: range.fromISO,
        toISO: range.toISO,
      }),
    [refresh, isPro, q, range.fromISO, range.toISO]
  );

  const total = useMemo(
    () => sumOtherIncome({ fromISO: range.fromISO, toISO: range.toISO }),
    [refresh, range.fromISO, range.toISO]
  );

  const topCats = useMemo(() => {
    if (!isPro) return [];
    return topOtherIncomeCategories({ fromISO: range.fromISO, toISO: range.toISO, limit: 8 });
  }, [isPro, refresh, range.fromISO, range.toISO]);

  const submit = useCallback(() => {
    const t = String(title || "").trim();
    const n = Number(String(amount || "").replace(",", "."));

    if (!t) {
      Alert.alert("تنبيه", "أدخل اسم الإيراد");
      return;
    }
    if (!Number.isFinite(n) || n <= 0) {
      Alert.alert("تنبيه", "أدخل مبلغ صحيح");
      return;
    }

    createOtherIncome({
      title: t,
      amount: n,
      category: isPro ? (String(category || "").trim() || null) : null,
      notes: String(notes || "").trim() || null,
    });

    setTitle("");
    setAmount("");
    setNotes("");
    setRefresh((x) => x + 1);
    Alert.alert("تم", "تم حفظ الإيراد");
  }, [title, amount, notes, category, isPro]);

  const confirmDelete = useCallback((uuid) => {
    Alert.alert("تأكيد", "حذف الإيراد؟", [
      { text: "إلغاء", style: "cancel" },
      {
        text: "حذف",
        style: "destructive",
        onPress: () => {
          softDeleteOtherIncome(uuid);
          setRefresh((x) => x + 1);
        },
      },
    ]);
  }, []);

  return (
    <ScrollView>
        <Screen>
      {/* Top bar */}
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <AppText bold>رجوع</AppText>
        </Pressable>
        <AppText bold style={{ fontSize: 18 }}>إيرادات أخرى</AppText>
        <View style={{ width: 60 }} />
      </View>

      {/* Add */}
      <Card>
        <AppText bold style={{ fontSize: 16 }}>إضافة إيراد</AppText>
        <View style={{ height: 10 }} />

        <AppInput label="العنوان" value={title} onChangeText={setTitle} placeholder="مثال: خدمات" />
        <View style={{ height: 10 }} />
        <AppInput label="المبلغ" value={amount} onChangeText={setAmount} keyboardType="numeric" placeholder="0" />

        <View style={{ height: 10 }} />

        {isPro ? (
          <AppInput
            label="التصنيف (Pro)"
            value={category}
            onChangeText={setCategory}
            placeholder="خدمات / عمولات / فوائد ..."
          />
        ) : (
          <ProLock
            title="تصنيفات الإيرادات (Pro)"
            subtitle="فعّل Pro لتصنيف الإيرادات وفلترتها حسب الفئات."
          />
        )}

        <View style={{ height: 10 }} />
        <AppInput label="ملاحظات (اختياري)" value={notes} onChangeText={setNotes} placeholder="..." />

        <View style={{ height: 12 }} />
        <AppButton title="حفظ الإيراد" onPress={submit} />
      </Card>

      <View style={{ height: 10 }} />

      {/* Filters / Summary */}
      <Card>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1 }}>
            <AppText bold style={{ fontSize: 16 }}>ملخص</AppText>
            <AppText style={{ color: theme.colors.muted, marginTop: 4 }} numberOfLines={1}>
              {isPro ? range.label : "آخر 30 يوم (Basic)"}
            </AppText>
          </View>

          <View style={styles.totalPill}>
            <AppText bold style={{ color: "#fff" }}>{fmt(total)}</AppText>
          </View>
        </View>

        <View style={{ height: 12 }} />

        {!isPro ? null : (
          <>
            <View style={styles.pillsRow}>
              <Pill active={preset === "TODAY"} title="اليوم" onPress={() => setPreset("TODAY")} />
              <Pill active={preset === "LAST_7"} title="آخر 7" onPress={() => setPreset("LAST_7")} />
              <Pill active={preset === "LAST_30"} title="آخر 30" onPress={() => setPreset("LAST_30")} />
            </View>
            <View style={styles.pillsRow}>
              <Pill active={preset === "THIS_MONTH"} title="هذا الشهر" onPress={() => setPreset("THIS_MONTH")} />
              <Pill active={preset === "PREV_MONTH"} title="الشهر الماضي" onPress={() => setPreset("PREV_MONTH")} />
              <Pill
                active={preset === "CUSTOM"}
                title="مخصص"
                onPress={() => {
                  setPreset("CUSTOM");
                  setCustomModal(true);
                }}
              />
            </View>

            <View style={{ height: 10 }} />
            <AppInput label="بحث (Pro)" value={q} onChangeText={setQ} placeholder="ابحث بالعنوان أو الملاحظات..." />
          </>
        )}
      </Card>

      <View style={{ height: 10 }} />

      {/* Categories (PRO) */}
      {isPro && (
        <>
          <Card>
            <View style={styles.rowBetween}>
              <AppText bold style={{ fontSize: 16 }}>أعلى التصنيفات</AppText>
              <AppText style={{ color: theme.colors.muted }}>Top {topCats.length}</AppText>
            </View>

            <View style={{ height: 10 }} />

            {topCats.length === 0 ? (
              <View style={{ paddingVertical: 10, alignItems: "center" }}>
                <AppText style={{ color: theme.colors.muted }}>لا يوجد تصنيفات</AppText>
              </View>
            ) : (
              topCats.map((c) => (
                <View key={c.category} style={styles.catRow}>
                  <AppText bold style={{ flex: 1 }} numberOfLines={1}>
                    {c.category}
                  </AppText>
                  <AppText bold>{fmt(c.total)}</AppText>
                </View>
              ))
            )}
          </Card>

          <View style={{ height: 10 }} />
        </>
      )}

      {/* List */}
      <Card style={{ flex: 1 }}>
        <View style={styles.rowBetween}>
          <AppText bold style={{ fontSize: 16 }}>قائمة الإيرادات</AppText>
          <Pressable onPress={() => setRefresh((x) => x + 1)} style={styles.refreshBtn}>
            <Ionicons name="refresh" size={18} color="#fff" />
          </Pressable>
        </View>

        <View style={{ height: 10 }} />

        <FlatList
          data={data}
          keyExtractor={(x) => x.uuid}
          contentContainerStyle={{ gap: 10, paddingBottom: 10 }}
          renderItem={({ item }) => (
            <View style={styles.rowItem}>
              <View style={styles.rowBetween}>
                <AppText bold style={{ flex: 1 }} numberOfLines={1}>
                  {item.title}
                </AppText>

                <Pressable onPress={() => confirmDelete(item.uuid)} style={styles.delPill}>
                  <AppText bold style={{ color: theme.colors.danger }}>حذف</AppText>
                </Pressable>
              </View>

              <View style={[styles.rowBetween, { marginTop: 6 }]}>
                <AppText style={{ color: theme.colors.muted }}>
                  {new Date(item.created_at).toLocaleString()}
                </AppText>

                <AppText bold style={{ fontSize: 16 }}>{fmt(item.amount)}</AppText>
              </View>

              {!!item.category && (
                <AppText style={{ color: theme.colors.muted, marginTop: 6 }} numberOfLines={1}>
                  التصنيف: {item.category}
                </AppText>
              )}

              {!!item.notes && (
                <AppText style={{ color: theme.colors.muted, marginTop: 6 }} numberOfLines={2}>
                  {item.notes}
                </AppText>
              )}
            </View>
          )}
          ListEmptyComponent={
            <View style={{ paddingVertical: 18, alignItems: "center" }}>
              <AppText style={{ color: theme.colors.muted }}>لا يوجد إيرادات</AppText>
            </View>
          }
        />
      </Card>

      {/* Custom modal */}
      <Modal visible={customModal} animationType="slide" onRequestClose={() => setCustomModal(false)}>
        <Screen>
          <View style={styles.topBar}>
            <Pressable onPress={() => setCustomModal(false)} style={styles.backBtn}>
              <AppText bold>رجوع</AppText>
            </Pressable>
            <AppText bold style={{ fontSize: 18 }}>فترة مخصصة</AppText>
            <View style={{ width: 60 }} />
          </View>

          <Card>
            <AppText style={{ color: theme.colors.muted }}>(صيغة التاريخ: YYYY-MM-DD)</AppText>
            <View style={{ height: 10 }} />
            <AppInput label="من" value={fromDate} onChangeText={setFromDate} placeholder="2026-01-01" />
            <View style={{ height: 10 }} />
            <AppInput label="إلى" value={toDate} onChangeText={setToDate} placeholder="2026-01-31" />
            <View style={{ height: 12 }} />
            <AppButton title="تطبيق" onPress={() => setCustomModal(false)} />
          </Card>
        </Screen>
      </Modal>
    </Screen>
    </ScrollView>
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

  rowBetween: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", gap: 10 },

  totalPill: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 14,
    height: 36,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },

  pillsRow: { flexDirection: "row-reverse", gap: 10, marginBottom: 10 },
  pill: {
    flex: 1,
    height: 42,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  pillActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  pillText: { color: theme.colors.text },
  pillTextActive: { color: "#fff" },

  catRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.bg,
    borderRadius: theme.radius.md,
    padding: 12,
    marginBottom: 8,
  },

  refreshBtn: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: "#111827",
    alignItems: "center",
    justifyContent: "center",
  },

  rowItem: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.bg,
    borderRadius: theme.radius.md,
    padding: 12,
  },

  delPill: {
    paddingHorizontal: 10,
    height: 34,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
});
