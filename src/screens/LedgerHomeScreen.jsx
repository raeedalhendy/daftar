import React, { useMemo } from "react";
import { View, StyleSheet, Pressable, FlatList } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

import Screen from "../components/Screen";
import Card from "../components/Card";
import AppText from "../components/AppText";

import { theme } from "../theme/theme";
import { getPlan } from "../utils/entitlements";

import { getLedgerTodayTotals } from "../features/ledger/ledger.repo";

function GridTile({ title, subtitle, icon, onPress, color }) {
  return (
    <Pressable onPress={onPress} style={{ flex: 1 }}>
      <Card style={[styles.tile, { borderColor: color ?? theme.colors.border }]}>
        <View style={styles.tileTop}>
          <View style={[styles.iconWrap, { backgroundColor: color ?? theme.colors.primary }]}>
            {icon}
          </View>
          <AppText bold style={styles.tileTitle} numberOfLines={1}>
            {title}
          </AppText>
        </View>

        {!!subtitle && (
          <AppText style={styles.tileSubtitle} numberOfLines={2}>
            {subtitle}
          </AppText>
        )}
      </Card>
    </Pressable>
  );
}

function fmt(n) {
  const x = Number(n ?? 0);
  return Number.isFinite(x) ? x.toLocaleString() : "0";
}

export default function LedgerHomeScreen({ navigation }) {
  const plan = useMemo(getPlan, []);
  const isPro = String(plan || "").toUpperCase() === "PRO";

  const today = useMemo(() => getLedgerTodayTotals(), []);
  const debtsToday = today?.debts_today ?? 0;
  const paymentsToday = today?.payments_today ?? 0;

  const tiles = useMemo(
    () => [
      {
        key: "customers",
        title: "الزبائن",
        subtitle: "ديون + دفعات + رصيد",
        color: theme.colors.primary,
        icon: <Ionicons name="people" size={22} color="#fff" />,
        go: () => navigation.navigate("LedgerCustomers"),
      },
      {
        key: "debts_today",
        title: "ديون اليوم",
        subtitle: fmt(debtsToday),
        color: "#EF4444",
        icon: <Ionicons name="add-circle" size={22} color="#fff" />,
        go: () => navigation.navigate("LedgerTodayList", { type: "DEBT" }),
      },
      {
        key: "payments_today",
        title: "دفعات اليوم",
        subtitle: fmt(paymentsToday),
        color: "#10B981",
        icon: <Ionicons name="cash" size={22} color="#fff" />,
        go: () => navigation.navigate("LedgerTodayList", { type: "PAYMENT" }),
      },

      // ✅ PRO: أكبر 10 ديون
      {
        key: "top_debtors",
        title: "أكبر 10 ديون",
        subtitle: isPro ? "أعلى أرصدة على الزبائن" : "متاح في Pro",
        color: "#8B5CF6",
        icon: <MaterialCommunityIcons name="trophy" size={22} color="#fff" />,
        go: () => {
          if (!isPro) {
            navigation.navigate("LedgerTopDebtorsLocked");
            return;
          }
          navigation.navigate("LedgerTopDebtors");
        },
      },
            {
  key: "alerts",
  title: "تنبيهات",
  subtitle: isPro ? "تأخير الدفع + دين كبير" : "متاح في Pro",
  color: "#F97316",
  icon: <Ionicons name="alert-circle" size={22} color="#fff" />,
  go: () => {
    if (!isPro) return navigation.navigate("LedgerProLocked", { title: "تنبيهات" });
    navigation.navigate("LedgerAlerts");
  },
},
{
  key: "reports_pro",
  title: "تقارير Pro",
  subtitle: isPro ? "شهري + فلتر زمني" : "متاح في Pro",
  color: "#8B5CF6",
  icon: <Ionicons name="stats-chart" size={22} color="#fff" />,
  go: () => {
    if (!isPro) return navigation.navigate("LedgerProLocked", { title: "تقارير Pro" });
    navigation.navigate("LedgerReportsPro");
  },
},
      {
        key: "mode",
        title: "تغيير الوضع",
        subtitle: "اختيار وضع آخر",
        color: "#111827",
        icon: <Ionicons name="options" size={22} color="#fff" />,
        go: () => navigation.navigate("ModeSelect", { allowBack: true }),
      },
      


    ],
    [navigation, isPro, debtsToday, paymentsToday]
  );

  return (
    <Screen>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <AppText bold style={styles.title}>دفتر الديون</AppText>
          <AppText style={styles.subtitle}>{isPro ? "Pro" : "Basic"}</AppText>
        </View>
      </View>

      <FlatList
        data={tiles}
        keyExtractor={(x) => x.key}
        numColumns={2}
        columnWrapperStyle={{ gap: 12 }}
        contentContainerStyle={{ paddingBottom: 20, gap: 12 }}
        renderItem={({ item }) => (
          <GridTile title={item.title} subtitle={item.subtitle} color={item.color} icon={item.icon} onPress={item.go} />
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
    direction:"rtl"
  },
  title: { fontSize: 26, letterSpacing: 0.2 },
  subtitle: { color: theme.colors.muted, marginTop: 4 },

  tile: { paddingVertical: 14, paddingHorizontal: 14, minHeight: 120, borderWidth: 1,direction:"rtl" },
  tileTop: { flexDirection: "row-reverse", alignItems: "center", gap: 10 },
  iconWrap: { width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  tileTitle: { fontSize: 16, flex: 1 },
  tileSubtitle: { color: theme.colors.muted, marginTop: 10, lineHeight: 18 },
});
