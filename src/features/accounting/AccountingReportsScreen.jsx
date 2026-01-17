import React, { useMemo, useState, useCallback } from "react";
import { View, StyleSheet, Pressable, FlatList, Modal, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import AppButton from "../../components/AppButton";
import AppInput from "../../components/AppInput";
import ProLock from "../../components/ProLock";
import { theme } from "../../theme/theme";
import { getPlan } from "../../utils/entitlements";

import { getAccountingSummaryRange, topAccountsRange, getRangePreset } from "./accounting.repo";

function fmt(n) {
  const x = Number(n ?? 0);
  return Number.isFinite(x) ? x.toLocaleString() : "0";
}

function Pill({ active, title, onPress }) {
  return (
    <Pressable onPress={onPress} style={[styles.pill, active && styles.pillActive]}>
      <AppText bold style={[styles.pillText, active && styles.pillTextActive]}>
        {title}
      </AppText>
    </Pressable>
  );
}

export default function AccountingReportsScreen({ navigation }) {
  const plan = useMemo(getPlan, []);
  const isPro = String(plan || "").toUpperCase() === "PRO";

  // ✅ Basic default: آخر 30 يوم
  const [preset, setPreset] = useState("LAST_30");

  // ✅ Pro custom range
  const [customModal, setCustomModal] = useState(false);
  const [fromDate, setFromDate] = useState(""); // YYYY-MM-DD
  const [toDate, setToDate] = useState(""); // YYYY-MM-DD

  const range = useMemo(() => {
    if (!isPro) {
      return getRangePreset("LAST_30");
    }

    if (preset !== "CUSTOM") {
      return getRangePreset(preset);
    }

    // custom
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

  const summary = useMemo(
    () => getAccountingSummaryRange({ fromISO: range.fromISO, toISO: range.toISO }),
    [range.fromISO, range.toISO]
  );

  const topAccounts = useMemo(
    () => topAccountsRange({ fromISO: range.fromISO, toISO: range.toISO, limit: 8 }),
    [range.fromISO, range.toISO]
  );

  const openCustom = useCallback(() => {
    if (!isPro) return;
    setCustomModal(true);
  }, [isPro]);

  const applyCustom = useCallback(() => {
    if (!fromDate.trim() || !toDate.trim()) {
      Alert.alert("تنبيه", "أدخل التاريخين بصيغة YYYY-MM-DD");
      return;
    }
    setPreset("CUSTOM");
    setCustomModal(false);
  }, [fromDate, toDate]);

  return (
    <Screen>
      {/* Top bar */}
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <AppText bold>رجوع</AppText>
        </Pressable>
        <AppText bold style={{ fontSize: 18 }}>تقارير المحاسبة</AppText>
        <View style={{ width: 60 }} />
      </View>

      {/* Filters */}
      <Card>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1 }}>
            <AppText bold style={{ fontSize: 16 }}>الفترة</AppText>
            <AppText style={{ color: theme.colors.muted, marginTop: 4 }} numberOfLines={1}>
              {isPro ? range.label : "آخر 30 يوم (Basic)"}
            </AppText>
          </View>

          <View style={styles.filterIcon}>
            <Ionicons name="calendar" size={18} color="#fff" />
          </View>
        </View>

        <View style={{ height: 12 }} />

        {!isPro ? (
          <ProLock
            title="فلتر زمني متقدم (Pro)"
            subtitle="في Basic التقارير تكون لآخر 30 يوم. فعّل Pro لاختيار فترة مخصصة."
          />
        ) : (
          <>
            <View style={styles.pillsRow}>
              <Pill active={preset === "TODAY"} title="اليوم" onPress={() => setPreset("TODAY")} />
              <Pill active={preset === "LAST_7"} title="آخر 7" onPress={() => setPreset("LAST_7")} />
              <Pill active={preset === "LAST_30"} title="آخر 30" onPress={() => setPreset("LAST_30")} />
            </View>

            <View style={styles.pillsRow}>
              <Pill active={preset === "THIS_MONTH"} title="هذا الشهر" onPress={() => setPreset("THIS_MONTH")} />
              <Pill active={preset === "PREV_MONTH"} title="الشهر الماضي" onPress={() => setPreset("PREV_MONTH")} />
              <Pill active={preset === "CUSTOM"} title="مخصص" onPress={openCustom} />
            </View>
          </>
        )}
      </Card>

      <View style={{ height: 10 }} />

      {/* Summary cards */}
      <Card>
        <AppText bold style={{ fontSize: 16 }}>الملخص</AppText>
        <View style={{ height: 10 }} />

        <View style={styles.summaryGrid}>
          <View style={styles.summaryBox}>
            <AppText style={styles.muted}>عدد القيود</AppText>
            <AppText bold style={styles.big}>{fmt(summary.count)}</AppText>
          </View>

          <View style={styles.summaryBox}>
            <AppText style={styles.muted}>إجمالي المدين</AppText>
            <AppText bold style={styles.big}>{fmt(summary.debit)}</AppText>
          </View>

          <View style={styles.summaryBox}>
            <AppText style={styles.muted}>إجمالي الدائن</AppText>
            <AppText bold style={styles.big}>{fmt(summary.credit)}</AppText>
          </View>

          <View style={styles.summaryBox}>
            <AppText style={styles.muted}>الفرق</AppText>
            <AppText
              bold
              style={{
                fontSize: 18,
                marginTop: 4,
                color: summary.diff >= 0 ? theme.colors.danger : theme.colors.success,
              }}
            >
              {fmt(summary.diff)}
            </AppText>
          </View>
        </View>
      </Card>

      <View style={{ height: 10 }} />

      {/* Top accounts */}
      <Card style={{ flex: 1 }}>
        <View style={styles.rowBetween}>
          <AppText bold style={{ fontSize: 16 }}>أكثر الحسابات حركة</AppText>
          <AppText style={styles.muted}>Top {topAccounts.length}</AppText>
        </View>

        <View style={{ height: 10 }} />

        <FlatList
          data={topAccounts}
          keyExtractor={(x, idx) => `${x.account}-${idx}`}
          contentContainerStyle={{ gap: 10, paddingBottom: 10 }}
          renderItem={({ item }) => (
            <View style={styles.accountRow}>
              <View style={{ flex: 1 }}>
                <AppText bold numberOfLines={1}>{item.account}</AppText>
                <AppText style={styles.muted}>
                  مدين: {fmt(item.debit)}  |  دائن: {fmt(item.credit)}
                </AppText>
              </View>

              <View style={styles.totalPill}>
                <AppText bold style={{ color: "#fff" }}>{fmt(item.total)}</AppText>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={{ paddingVertical: 18, alignItems: "center" }}>
              <AppText style={styles.muted}>لا يوجد بيانات</AppText>
            </View>
          }
        />
      </Card>

      {/* Custom modal (Pro) */}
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
            <AppText style={styles.muted}>(صيغة التاريخ: YYYY-MM-DD)</AppText>
            <View style={{ height: 10 }} />

            <AppInput label="من" value={fromDate} onChangeText={setFromDate} placeholder="2026-01-01" />
            <View style={{ height: 10 }} />
            <AppInput label="إلى" value={toDate} onChangeText={setToDate} placeholder="2026-01-31" />

            <View style={{ height: 12 }} />
            <AppButton title="تطبيق" onPress={applyCustom} />
          </Card>
        </Screen>
      </Modal>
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

  muted: { color: theme.colors.muted },
  big: { fontSize: 18, marginTop: 4 },

  rowBetween: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", gap: 10 },

  filterIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: "#111827",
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

  summaryGrid: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 10 },
  summaryBox: {
    width: "48%",
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.bg,
    borderRadius: theme.radius.md,
    padding: 12,
  },

  accountRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.bg,
    borderRadius: theme.radius.md,
    padding: 12,
  },
  totalPill: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 12,
    height: 34,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
});
