import React, { useMemo, useState } from "react";
import { View, StyleSheet, Pressable, FlatList } from "react-native";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import AppInput from "../../components/AppInput";
import { theme } from "../../theme/theme";

import { listLedgerHighDebtCustomers, listLedgerOverdueCustomers } from "./ledger.repo";

function fmt(n) {
  const x = Number(n ?? 0);
  return Number.isFinite(x) ? x.toLocaleString() : "0";
}

export default function LedgerAlertsScreen({ navigation }) {
  const [tab, setTab] = useState("OVERDUE"); // OVERDUE | HIGH
  const [days, setDays] = useState("30");
  const [threshold, setThreshold] = useState("100000");

  const overdueData = useMemo(() => {
    const d = Number(days);
    return listLedgerOverdueCustomers({ days: Number.isFinite(d) ? d : 30, limit: 200 });
  }, [days]);

  const highData = useMemo(() => {
    const th = Number(threshold);
    return listLedgerHighDebtCustomers({ threshold: Number.isFinite(th) ? th : 100000, limit: 200 });
  }, [threshold]);

  const data = tab === "OVERDUE" ? overdueData : highData;

  return (
    <Screen>
      {/* Top */}
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <AppText bold>رجوع</AppText>
        </Pressable>
        <AppText bold style={{ fontSize: 18 }}>تنبيهات</AppText>
        <View style={{ width: 60 }} />
      </View>

      {/* Tabs */}
      <View style={styles.switchRow}>
        <Pressable
          onPress={() => setTab("OVERDUE")}
          style={[styles.switchPill, tab === "OVERDUE" && styles.switchPillActive]}
        >
          <AppText bold style={[styles.switchText, tab === "OVERDUE" && styles.switchTextActive]}>
            تأخير الدفع
          </AppText>
        </Pressable>

        <Pressable
          onPress={() => setTab("HIGH")}
          style={[styles.switchPill, tab === "HIGH" && styles.switchPillActive]}
        >
          <AppText bold style={[styles.switchText, tab === "HIGH" && styles.switchTextActive]}>
            دين كبير
          </AppText>
        </Pressable>
      </View>

      {/* Filters */}
      <Card style={{ marginBottom: 10 }}>
        {tab === "OVERDUE" ? (
          <AppInput
            label="اعتبر متأخر إذا آخر دفعة قبل (أيام)"
            value={days}
            onChangeText={setDays}
            keyboardType="numeric"
            placeholder="مثال: 30"
          />
        ) : (
          <AppInput
            label="حد الدين الكبير (>=)"
            value={threshold}
            onChangeText={setThreshold}
            keyboardType="numeric"
            placeholder="مثال: 100000"
          />
        )}
      </Card>

      {/* List */}
      <FlatList
        data={data}
        keyExtractor={(x) => x.uuid}
        contentContainerStyle={{ gap: 10, paddingBottom: 20 }}
        renderItem={({ item }) => {
          const bal = Number(item.balance ?? 0);
          return (
            <Pressable onPress={() => navigation.navigate("LedgerCustomerAccount", { uuid: item.uuid })}>
              <Card style={{ paddingVertical: 12 }}>
                <View style={styles.rowBetween}>
                  <AppText bold style={{ flex: 1 }} numberOfLines={1}>
                    {item.name}
                  </AppText>
                  <AppText bold style={{ color: theme.colors.danger, fontSize: 16 }}>
                    {fmt(bal)}
                  </AppText>
                </View>

                <View style={[styles.rowBetween, { marginTop: 6 }]}>
                  <AppText style={{ color: theme.colors.muted }} numberOfLines={1}>
                    {item.phone || ""}
                  </AppText>

                  {tab === "OVERDUE" && (
                    <AppText style={{ color: theme.colors.muted }}>
                      آخر دفعة: {item.last_payment_at ? new Date(item.last_payment_at).toLocaleDateString() : "لا يوجد"}
                    </AppText>
                  )}
                </View>

                <View style={[styles.rowBetween, { marginTop: 6 }]}>
                  <AppText style={{ color: theme.colors.muted }}>ديون: {fmt(item.debts)}</AppText>
                  <AppText style={{ color: theme.colors.muted }}>دفعات: {fmt(item.payments)}</AppText>
                </View>
              </Card>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <View style={{ paddingVertical: 20, alignItems: "center" }}>
            <AppText style={{ color: theme.colors.muted }}>لا يوجد نتائج</AppText>
          </View>
        }
      />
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

  switchRow: { flexDirection: "row-reverse", gap: 10, marginBottom: 10 },
  switchPill: {
    flex: 1,
    height: 44,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  switchPillActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  switchText: { color: theme.colors.text },
  switchTextActive: { color: "#fff" },

  rowBetween: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
});
