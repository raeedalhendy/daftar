import React, { useMemo } from "react";
import { View, StyleSheet, Pressable, FlatList } from "react-native";
import { Ionicons, MaterialCommunityIcons, Feather } from "@expo/vector-icons";

import Screen from "../components/Screen";
import Card from "../components/Card";
import AppText from "../components/AppText";
import { theme } from "../theme/theme";
import { getPlan } from "../utils/entitlements";
import { APP_MODES, setAppMode } from "../utils/appMode.repo";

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

export default function DistributorHomeScreen({ navigation }) {
  const plan = useMemo(getPlan, []);
  const isPro = String(plan || "").toUpperCase() === "PRO";

  const tiles = useMemo(
    () => [
      {
        key: "customers",
        title: "الزبائن",
        subtitle: "إضافة + حسابات",
        color: theme.colors.primary,
        icon: <Ionicons name="people" size={22} color="#fff" />,
        go: () => navigation.navigate("DistributorCustomers"),
      },
      {
        key: "items",
        title: "المنتجات",
        subtitle: "أسعار + باركود + تكلفة",
        color: "#0EA5E9",
        icon: <Feather name="box" size={22} color="#fff" />,
        go: () => navigation.navigate("DistributorItems"),
      },
      {
        key: "invoices",
        title: "الفواتير",
        subtitle: "بيع سريع + دفعات",
        color: "#10B981",
        icon: <MaterialCommunityIcons name="receipt" size={22} color="#fff" />,
        go: () => navigation.navigate("DistributorInvoices"),
      },
      {
        key: "stock",
        title: "المخزون",
        subtitle: "منخفض + نفد",
        color: "#F59E0B",
        icon: <MaterialCommunityIcons name="warehouse" size={22} color="#fff" />,
        go: () => navigation.navigate("DistributorStock"),
      },
      {
        key: "reports",
        title: "التقارير",
        subtitle: isPro ? "أرباح + أفضل زبائن" : "ملخص مبيعات (Pro للأرباح)",
        color: "#8B5CF6",
        icon: <Ionicons name="stats-chart" size={22} color="#fff" />,
        go: () => navigation.navigate("DistributorReports"),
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
    [navigation, isPro]
  );

  return (
    <Screen>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <AppText bold style={styles.title}>لوحة الموزّع</AppText>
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
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12,direction:"rtl" },
  title: { fontSize: 26, letterSpacing: 0.2 },
  subtitle: { color: theme.colors.muted, marginTop: 4 },

  tile: { paddingVertical: 14, paddingHorizontal: 14, minHeight: 120, borderWidth: 1 },
  tileTop: { flexDirection: "row-reverse", alignItems: "center", gap: 10 },
  iconWrap: { width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  tileTitle: { fontSize: 16, flex: 1,direction:"rtl" },
  tileSubtitle: { color: theme.colors.muted, marginTop: 10, lineHeight: 18 ,direction:"rtl"},
});
