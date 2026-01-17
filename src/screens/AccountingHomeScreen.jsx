import React, { useMemo } from "react";
import { View, StyleSheet, Pressable, FlatList } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

import Screen from "../components/Screen";
import Card from "../components/Card";
import AppText from "../components/AppText";
import { theme } from "../theme/theme";
import { getPlan } from "../utils/entitlements";

function GridTile({ title, subtitle, icon, onPress, color, badge }) {
  return (
    <Pressable onPress={onPress} style={{ flex: 1 }}>
      <Card style={[styles.tile, { borderColor: color ?? theme.colors.border }]}>
        <View style={styles.tileTop}>
          <View style={[styles.iconWrap, { backgroundColor: color ?? theme.colors.primary }]}>
            {icon}
          </View>

          <View style={{ flex: 1 }}>
            <AppText bold style={styles.tileTitle} numberOfLines={1}>
              {title}
            </AppText>
            {!!subtitle && (
              <AppText style={styles.tileSubtitle} numberOfLines={2}>
                {subtitle}
              </AppText>
            )}
          </View>

          {!!badge && (
            <View style={styles.badge}>
              <AppText bold style={{ color: "#fff", fontSize: 12 }}>
                {badge}
              </AppText>
            </View>
          )}
        </View>
      </Card>
    </Pressable>
  );
}

export default function AccountingHomeScreen({ navigation }) {
  const plan = useMemo(getPlan, []);
  const isPro = String(plan || "").toUpperCase() === "PRO";

  const goPro = (title = "ميزة Pro") =>
    navigation.navigate("AccountingProLocked", { title });

  const tiles = useMemo(() => {
    const base = [
      {
        key: "dash",
        title: "نظرة عامة",
        subtitle: "ملخص سريع: ربح/خسارة + نقد",
        color: "#10B981",
        icon: <Ionicons name="grid" size={22} color="#fff" />,
        go: () => navigation.navigate("AccountingDashboard"),
      },
      {
        key: "journal",
        title: "قيود يومية",
        subtitle: "إضافة قيد: مدين/دائن",
        color: "#0EA5E9",
        icon: <MaterialCommunityIcons name="notebook-edit" size={22} color="#fff" />,
        go: () => navigation.navigate("AccountingJournal"),
      },
      {
        key: "reports",
        title: "التقارير",
        subtitle: isPro ? "تحليل متقدم" : "ملخص بسيط",
        color: "#8B5CF6",
        icon: <Ionicons name="stats-chart" size={22} color="#fff" />,
        go: () => navigation.navigate("AccountingReports"),
      },
    ];

    const proOnly = [
      {
        key: "expenses",
        title: "المصروفات",
        subtitle: "وقود • صيانة • رواتب",
        color: "#F97316",
        icon: <Ionicons name="cash-outline" size={22} color="#fff" />,
        badge: "PRO",
                go: () => navigation.navigate("AccountingExpenses"),

      },
    //   {
    //     key: "income",
    //     title: "إيرادات أخرى",
    //     subtitle: "غير المبيعات (خدمات/إيجارات)",
    //     color: "#22C55E",
    //     icon: <Ionicons name="trending-up" size={22} color="#fff" />,
    //     badge: "PRO",
    //     go: () => (isPro ? navigation.navigate("AccountingOtherIncome") : goPro("إيرادات أخرى")),
    //   },
      {
        key: "arap",
        title: "الذمم",
        subtitle: "زبائن + موردين (عليهم/لهم)",
        color: "#EF4444",
        icon: <Ionicons name="people" size={22} color="#fff" />,
        badge: "PRO",
                        go: () => navigation.navigate("AccountingDebts"),

      },
      {
        key: "pl",
        title: "أرباح وخسائر",
        subtitle: "P&L للفترة المختارة",
        color: "#111827",
        icon: <Ionicons name="document-text" size={22} color="#fff" />,
        badge: "PRO",
                        go: () => navigation.navigate("AccountingPL"),

      },
      
    ];

    const settings = [
      {
        key: "mode",
        title: "تغيير الوضع",
        subtitle: "اختيار وضع آخر",
        color: "#334155",
        icon: <Ionicons name="options" size={22} color="#fff" />,
        go: () => navigation.navigate("ModeSelect", { allowBack: true }),
      },
      
    ];

    // ترتيب منطقي:
    // أساسيات + (Pro) + إعدادات
    return [...base, ...proOnly, ...settings];
  }, [navigation, isPro]);

  return (
    <Screen style={[{}]}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <AppText bold style={styles.title}>المحاسبة</AppText>
          <AppText style={styles.subtitle}>
            {isPro ? "Pro" : "Basic"} • لوحة محاسبية كاملة
          </AppText>
        </View>
      </View>

      <FlatList
        data={tiles}
        keyExtractor={(x) => x.key}
        numColumns={2}
        columnWrapperStyle={{ gap: 12 }}
        contentContainerStyle={{ paddingBottom: 20, gap: 12 }}
        renderItem={({ item }) => (
          <GridTile
            title={item.title}
            subtitle={item.subtitle}
            color={item.color}
            icon={item.icon}
            badge={item.badge}
            onPress={item.go}
          />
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
  title: { fontSize: 26, letterSpacing: 0.2, },
  subtitle: { color: theme.colors.muted, marginTop: 4 },

  tile: { paddingVertical: 14, paddingHorizontal: 14, minHeight: 120, borderWidth: 1 },
  tileTop: { flexDirection: "row", alignItems: "flex-start", gap: 10 },

  iconWrap: { width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center" },

  tileTitle: { fontSize: 16 ,direction:"rtl"},
  tileSubtitle: { color: theme.colors.muted, marginTop: 6, lineHeight: 18,direction:"rtl" },

  badge: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 10,
    height: 26,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "flex-start",
    position:'absolute',
    left:0,
    bottom:0
  },
});
