import React, { useMemo, useState } from "react";
import { View, StyleSheet, Pressable, FlatList, ScrollView } from "react-native";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import ProLock from "../../components/ProLock";

import { theme } from "../../theme/theme";
import { getPlan } from "../../utils/entitlements";

import {
  getRangePreset,
  reportSalesSummary,
  reportProfitSummary,
  reportTopProducts,
  reportTopProfitProducts,
  reportTopCustomers,
} from "./reports.repo";

function fmt(n) {
  const x = Number(n ?? 0);
  return Number.isFinite(x) ? x.toLocaleString() : "0";
}

export default function ReportsScreen() {
  const plan = useMemo(getPlan, []);
  const isPro = String(plan || "").toUpperCase() === "PRO";

  const [preset, setPreset] = useState("TODAY"); // TODAY | LAST_7 | THIS_MONTH

  // ✅ داخل PRO: تبويب فرعي للقوائم
  const [proTab, setProTab] = useState("TOP_SOLD"); // TOP_SOLD | TOP_PROFIT | TOP_CUSTOMERS

  const range = useMemo(() => getRangePreset(preset), [preset]);

  // ✅ BASIC summary
  const sales = useMemo(
    () => reportSalesSummary({ fromISO: range.fromISO, toISO: range.toISO }),
    [range.fromISO, range.toISO]
  );

  // 🔒 PRO only
  const profit = useMemo(() => {
    if (!isPro) return null;
    return reportProfitSummary({ fromISO: range.fromISO, toISO: range.toISO });
  }, [isPro, range.fromISO, range.toISO]);

  const topSold = useMemo(() => {
    if (!isPro) return [];
    return reportTopProducts({ fromISO: range.fromISO, toISO: range.toISO, limit: 10 });
  }, [isPro, range.fromISO, range.toISO]);

  const topProfit = useMemo(() => {
    if (!isPro) return [];
    return reportTopProfitProducts({ fromISO: range.fromISO, toISO: range.toISO, limit: 10 });
  }, [isPro, range.fromISO, range.toISO]);

  const topCustomers = useMemo(() => {
    if (!isPro) return [];
    return reportTopCustomers({ fromISO: range.fromISO, toISO: range.toISO, limit: 10 });
  }, [isPro, range.fromISO, range.toISO]);

  const listData = useMemo(() => {
    if (!isPro) return [];
    if (proTab === "TOP_PROFIT") return topProfit;
    if (proTab === "TOP_CUSTOMERS") return topCustomers;
    return topSold;
  }, [isPro, proTab, topSold, topProfit, topCustomers]);

  return (
    <Screen>
      {/* ملاحظة: Screen عندك غالباً فيه SafeArea بدون ScrollView */}
      <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <AppText bold style={styles.title}>التقارير</AppText>
            <AppText style={styles.subtitle}>
              {preset === "TODAY" ? "اليوم" : preset === "LAST_7" ? "آخر 7 أيام" : "هذا الشهر"}
            </AppText>
          </View>
        </View>

        {/* Presets */}
        <View style={styles.tabsRow}>
          <Pressable
            onPress={() => setPreset("TODAY")}
            style={[styles.tabPill, preset === "TODAY" && styles.tabPillActive]}
          >
            <AppText bold style={[styles.tabText, preset === "TODAY" && styles.tabTextActive]}>
              اليوم
            </AppText>
          </Pressable>

          <Pressable
            onPress={() => setPreset("LAST_7")}
            style={[styles.tabPill, preset === "LAST_7" && styles.tabPillActive]}
          >
            <AppText bold style={[styles.tabText, preset === "LAST_7" && styles.tabTextActive]}>
              آخر 7 أيام
            </AppText>
          </Pressable>

          <Pressable
            onPress={() => setPreset("THIS_MONTH")}
            style={[styles.tabPill, preset === "THIS_MONTH" && styles.tabPillActive]}
          >
            <AppText bold style={[styles.tabText, preset === "THIS_MONTH" && styles.tabTextActive]}>
              هذا الشهر
            </AppText>
          </Pressable>
        </View>

        {/* BASIC: Sales summary */}
        <Card>
          <AppText bold style={{ fontSize: 16 }}>ملخص المبيعات</AppText>
          <View style={{ height: 10 }} />

          <View style={styles.kpiRow}>
            <View style={styles.kpiBox}>
              <AppText style={styles.muted}>إجمالي المبيعات</AppText>
              <AppText bold style={styles.kpi}>{fmt(sales.total_sales)}</AppText>
            </View>

            <View style={styles.kpiBox}>
              <AppText style={styles.muted}>المقبوض</AppText>
              <AppText bold style={styles.kpi}>{fmt(sales.total_paid)}</AppText>
            </View>
          </View>

          <View style={{ height: 10 }} />

          <View style={styles.kpiRow}>
            <View style={styles.kpiBox}>
              <AppText style={styles.muted}>عدد الفواتير</AppText>
              <AppText bold style={styles.kpi}>{fmt(sales.invoices_count)}</AppText>
            </View>

            <View style={styles.kpiBox}>
              <AppText style={styles.muted}>مدفوعة / جزئي / غير</AppText>
              <AppText bold style={styles.kpi}>
                {fmt(sales.paid_count)} / {fmt(sales.partial_count)} / {fmt(sales.unpaid_count)}
              </AppText>
            </View>
          </View>
        </Card>

        <View style={{ height: 10 }} />

        {/* PRO: Profit + Lists */}
        {!isPro ? (
          <ProLock
            title="الأرباح + تقارير متقدمة (Pro)"
            subtitle="فعّل Pro حتى يظهر الربح + أكثر المنتجات ربحاً + أفضل الزبائن."
          />
        ) : (
          <>
            <Card>
              <AppText bold style={{ fontSize: 16 }}>الأرباح</AppText>
              <View style={{ height: 10 }} />

              <View style={styles.kpiRow}>
                <View style={styles.kpiBox}>
                  <AppText style={styles.muted}>الإيراد (بنود)</AppText>
                  <AppText bold style={styles.kpi}>{fmt(profit?.revenue_lines ?? 0)}</AppText>
                </View>

                <View style={styles.kpiBox}>
                  <AppText style={styles.muted}>التكلفة</AppText>
                  <AppText bold style={styles.kpi}>{fmt(profit?.cost_total ?? 0)}</AppText>
                </View>
              </View>

              <View style={{ height: 10 }} />

              <View style={styles.profitBox}>
                <AppText style={styles.muted}>الربح</AppText>
                <AppText
                  bold
                  style={{
                    fontSize: 22,
                    color: (profit?.profit_total ?? 0) >= 0 ? theme.colors.success : theme.colors.danger,
                  }}
                >
                  {fmt(profit?.profit_total ?? 0)}
                </AppText>
              </View>
            </Card>

            <View style={{ height: 10 }} />

            {/* PRO sub-tabs */}
            <View style={styles.proTabsRow}>
              <Pressable
                onPress={() => setProTab("TOP_SOLD")}
                style={[styles.proTabPill, proTab === "TOP_SOLD" && styles.proTabPillActive]}
              >
                <AppText bold style={[styles.proTabText, proTab === "TOP_SOLD" && styles.proTabTextActive]}>
                  الأكثر مبيعاً
                </AppText>
              </Pressable>

              <Pressable
                onPress={() => setProTab("TOP_PROFIT")}
                style={[styles.proTabPill, proTab === "TOP_PROFIT" && styles.proTabPillActive]}
              >
                <AppText bold style={[styles.proTabText, proTab === "TOP_PROFIT" && styles.proTabTextActive]}>
                  الأكثر ربحاً
                </AppText>
              </Pressable>

              <Pressable
                onPress={() => setProTab("TOP_CUSTOMERS")}
                style={[styles.proTabPill, proTab === "TOP_CUSTOMERS" && styles.proTabPillActive]}
              >
                <AppText bold style={[styles.proTabText, proTab === "TOP_CUSTOMERS" && styles.proTabTextActive]}>
                  أفضل الزبائن
                </AppText>
              </Pressable>
            </View>

            <Card>
              <AppText bold style={{ fontSize: 16 }}>
                {proTab === "TOP_SOLD"
                  ? "الأكثر مبيعاً"
                  : proTab === "TOP_PROFIT"
                  ? "الأكثر ربحاً"
                  : "أفضل الزبائن"}
              </AppText>

              <View style={{ height: 10 }} />

              <FlatList
                data={listData}
                keyExtractor={(x, i) => String(x.item_uuid || x.customer_uuid || i)}
                scrollEnabled={false} // ✅ لأننا داخل ScrollView
                contentContainerStyle={{ gap: 10, paddingBottom: 10 }}
                renderItem={({ item, index }) => {
                  // TOP CUSTOMERS
                  if (proTab === "TOP_CUSTOMERS") {
                    return (
                      <View style={styles.topRow}>
                        <View style={{ width: 26, alignItems: "center" }}>
                          <AppText bold>{index + 1}</AppText>
                        </View>

                        <View style={{ flex: 1 }}>
                          <AppText bold numberOfLines={1}>
                            {item.customer_name?.trim() ? item.customer_name : "زبون"}
                          </AppText>
                          <AppText style={styles.muted} numberOfLines={1}>
                            فواتير: {fmt(item.invoices_count)} | مدفوع: {fmt(item.total_paid)} | متبقي: {fmt(item.remaining)}
                          </AppText>
                        </View>

                        <AppText bold>{fmt(item.total_sales)}</AppText>
                      </View>
                    );
                  }

                  // TOP PROFIT
                  if (proTab === "TOP_PROFIT") {
                    return (
                      <View style={styles.topRow}>
                        <View style={{ width: 26, alignItems: "center" }}>
                          <AppText bold>{index + 1}</AppText>
                        </View>

                        <View style={{ flex: 1 }}>
                          <AppText bold numberOfLines={1}>{item.item_name}</AppText>
                          <AppText style={styles.muted} numberOfLines={1}>
                            ربح: {fmt(item.profit)} | كمية: {fmt(item.qty_sold)} | إيراد: {fmt(item.revenue)}
                          </AppText>
                        </View>

                        <AppText bold>{fmt(item.profit)}</AppText>
                      </View>
                    );
                  }

                  // TOP SOLD
                  return (
                    <View style={styles.topRow}>
                      <View style={{ width: 26, alignItems: "center" }}>
                        <AppText bold>{index + 1}</AppText>
                      </View>

                      <AppText bold style={{ flex: 1 }} numberOfLines={1}>
                        {item.item_name}
                      </AppText>

                      <AppText style={styles.muted}>× {fmt(item.qty_sold)}</AppText>
                      <AppText bold>{fmt(item.revenue)}</AppText>
                    </View>
                  );
                }}
                ListEmptyComponent={
                  <View style={{ paddingVertical: 14, alignItems: "center" }}>
                    <AppText style={styles.muted}>لا يوجد بيانات</AppText>
                  </View>
                }
              />
            </Card>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
  },
  title: { fontSize: 24 },
  subtitle: { color: theme.colors.muted, marginTop: 2 },

  muted: { color: theme.colors.muted },

  tabsRow: {
    flexDirection: "row-reverse",
    gap: 10,
    marginBottom: 10,
  },
  tabPill: {
    flex: 1,
    height: 44,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  tabPillActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  tabText: { color: theme.colors.text },
  tabTextActive: { color: "#fff" },

  kpiRow: { flexDirection: "row-reverse", gap: 10 },
  kpiBox: {
    flex: 1,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.bg,
    borderRadius: theme.radius.md,
    padding: 12,
    gap: 6,
  },
  kpi: { fontSize: 18 },

  profitBox: {
    height: 80,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.bg,
    borderRadius: theme.radius.md,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },

  proTabsRow: {
    flexDirection: "row-reverse",
    gap: 10,
    marginBottom: 10,
  },
  proTabPill: {
    flex: 1,
    height: 44,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
  },
  proTabPillActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  proTabText: { color: theme.colors.text, fontSize: 12 },
  proTabTextActive: { color: "#fff" },

  topRow: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.bg,
    borderRadius: theme.radius.md,
    padding: 12,
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
  },
});
