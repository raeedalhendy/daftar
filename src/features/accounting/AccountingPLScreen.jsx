import React, { useMemo, useState } from "react";
import { View, StyleSheet, Pressable } from "react-native";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import ProLock from "../../components/ProLock";
import { theme } from "../../theme/theme";
import { getPlan } from "../../utils/entitlements";

import { sumExpenses, topExpenseCategories } from "./accountingExpenses.repo";
import { sumOtherIncome, topOtherIncomeCategories, getRangePreset } from "./accountingIncome.repo";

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

export default function AccountingPLScreen({ navigation }) {
  const plan = useMemo(getPlan, []);
  const isPro = String(plan || "").toUpperCase() === "PRO";

  const [preset, setPreset] = useState(isPro ? "THIS_MONTH" : "LAST_30");

  const range = useMemo(() => {
    if (!isPro) return getRangePreset("LAST_30");
    return getRangePreset(preset);
  }, [isPro, preset]);

  const income = useMemo(
    () => sumOtherIncome({ fromISO: range.fromISO, toISO: range.toISO }),
    [range.fromISO, range.toISO]
  );
  const expenses = useMemo(
    () => sumExpenses({ fromISO: range.fromISO, toISO: range.toISO }),
    [range.fromISO, range.toISO]
  );

  const net = useMemo(() => Number(income ?? 0) - Number(expenses ?? 0), [income, expenses]);

  const topInc = useMemo(() => (isPro ? topOtherIncomeCategories({ fromISO: range.fromISO, toISO: range.toISO }) : []), [
    isPro,
    range.fromISO,
    range.toISO,
  ]);
  const topExp = useMemo(() => (isPro ? topExpenseCategories({ fromISO: range.fromISO, toISO: range.toISO }) : []), [
    isPro,
    range.fromISO,
    range.toISO,
  ]);

  return (
    <Screen>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <AppText bold>رجوع</AppText>
        </Pressable>
        <AppText bold style={{ fontSize: 18 }}>أرباح وخسائر</AppText>
        <View style={{ width: 60 }} />
      </View>

      <Card>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1 }}>
            <AppText style={{ color: theme.colors.muted }}>الفترة</AppText>
            <AppText bold style={{ fontSize: 16, marginTop: 4 }}>
              {isPro ? range.label : "آخر 30 يوم (Basic)"}
            </AppText>
          </View>

          <View style={[styles.netPill, { backgroundColor: net >= 0 ? theme.colors.success : theme.colors.danger }]}>
            <AppText bold style={{ color: "#fff" }}>الصافي: {fmt(net)}</AppText>
          </View>
        </View>

        <View style={{ height: 12 }} />

        <View style={styles.rowBetween}>
          <View style={styles.kpiBox}>
            <AppText style={{ color: theme.colors.muted }}>إيرادات أخرى</AppText>
            <AppText bold style={{ fontSize: 18 }}>{fmt(income)}</AppText>
          </View>

          <View style={styles.kpiBox}>
            <AppText style={{ color: theme.colors.muted }}>مصروفات</AppText>
            <AppText bold style={{ fontSize: 18 }}>{fmt(expenses)}</AppText>
          </View>
        </View>

        <View style={{ height: 12 }} />

        {isPro ? (
          <>
            <View style={styles.pillsRow}>
              <Pill active={preset === "TODAY"} title="اليوم" onPress={() => setPreset("TODAY")} />
              <Pill active={preset === "LAST_7"} title="آخر 7" onPress={() => setPreset("LAST_7")} />
              <Pill active={preset === "LAST_30"} title="آخر 30" onPress={() => setPreset("LAST_30")} />
            </View>
            <View style={styles.pillsRow}>
              <Pill active={preset === "THIS_MONTH"} title="هذا الشهر" onPress={() => setPreset("THIS_MONTH")} />
              <Pill active={preset === "PREV_MONTH"} title="الشهر الماضي" onPress={() => setPreset("PREV_MONTH")} />
              <Pill active={preset === "ALL"} title="كل الوقت" onPress={() => setPreset("ALL")} />
            </View>
          </>
        ) : (
          <ProLock title="فلترة زمنية (Pro)" subtitle="فعّل Pro لاختيار فترة زمنية متقدمة وملخص تصنيفات." />
        )}
      </Card>

      <View style={{ height: 10 }} />

      {isPro ? (
        <>
          <Card>
            <AppText bold style={{ fontSize: 16 }}>أعلى تصنيفات الإيرادات</AppText>
            <View style={{ height: 10 }} />

            {topInc.length === 0 ? (
              <View style={{ paddingVertical: 10, alignItems: "center" }}>
                <AppText style={{ color: theme.colors.muted }}>لا يوجد</AppText>
              </View>
            ) : (
              topInc.map((c) => (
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

          <Card>
            <AppText bold style={{ fontSize: 16 }}>أعلى تصنيفات المصروفات</AppText>
            <View style={{ height: 10 }} />

            {topExp.length === 0 ? (
              <View style={{ paddingVertical: 10, alignItems: "center" }}>
                <AppText style={{ color: theme.colors.muted }}>لا يوجد</AppText>
              </View>
            ) : (
              topExp.map((c) => (
                <View key={c.category} style={styles.catRow}>
                  <AppText bold style={{ flex: 1 }} numberOfLines={1}>
                    {c.category}
                  </AppText>
                  <AppText bold>{fmt(c.total)}</AppText>
                </View>
              ))
            )}
          </Card>
        </>
      ) : null}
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

  rowBetween: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", gap: 10 },

  netPill: {
    paddingHorizontal: 14,
    height: 38,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },

  kpiBox: {
    flex: 1,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.bg,
    borderRadius: theme.radius.md,
    padding: 12,
    gap: 6,
  },

  pillsRow: { flexDirection: "row-reverse", gap: 10, marginTop: 10 },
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
});
