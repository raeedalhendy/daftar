import React, { useMemo, useState } from "react";
import { View, StyleSheet, Pressable, FlatList } from "react-native";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import { theme } from "../../theme/theme";

import { listLedgerTodayEntries } from "./ledger.repo";

function fmt(n) {
  const x = Number(n ?? 0);
  return Number.isFinite(x) ? x.toLocaleString() : "0";
}

export default function LedgerTodayListScreen({ navigation, route }) {
  const type = route?.params?.type === "PAYMENT" ? "PAYMENT" : "DEBT";
  const title = type === "PAYMENT" ? "دفعات اليوم" : "ديون اليوم";

  const [refresh] = useState(0);
  const data = useMemo(() => listLedgerTodayEntries(type, { limit: 200 }), [type, refresh]);

  return (
    <Screen>
      {/* Top */}
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <AppText bold>رجوع</AppText>
        </Pressable>
        <AppText bold style={{ fontSize: 18 }}>{title}</AppText>
        <View style={{ width: 60 }} />
      </View>

      <Card style={{ paddingVertical: 12 }}>
        <View style={styles.rowBetween}>
          <AppText style={{ color: theme.colors.muted }}>عدد العمليات</AppText>
          <AppText bold style={{ fontSize: 16 }}>{data.length}</AppText>
        </View>
      </Card>

      <View style={{ height: 10 }} />

      <FlatList
        data={data}
        keyExtractor={(x) => x.uuid}
        contentContainerStyle={{ gap: 10, paddingBottom: 20 }}
        renderItem={({ item }) => {
          const isDebt = item.type === "DEBT";
          return (
            <Card style={styles.rowCard}>
              <View style={styles.rowBetween}>
                <AppText bold style={{ flex: 1 }} numberOfLines={1}>
                  {item.customer_name || "زبون محذوف"}
                </AppText>
                <AppText
                  bold
                  style={{
                    color: isDebt ? theme.colors.danger : theme.colors.success,
                    fontSize: 16,
                  }}
                >
                  {isDebt ? "+" : "-"} {fmt(item.amount)}
                </AppText>
              </View>

              <View style={[styles.rowBetween, { marginTop: 6 }]}>
                <AppText style={{ color: theme.colors.muted }} numberOfLines={1}>
                  {item.notes || ""}
                </AppText>
                <AppText style={{ color: theme.colors.muted }}>
                  {new Date(item.created_at).toLocaleTimeString()}
                </AppText>
              </View>

              {/* اختياري: فتح حساب الزبون */}
              {!!item.customer_uuid && (
                <Pressable
                  onPress={() => navigation.navigate("LedgerCustomerAccount", { uuid: item.customer_uuid })}
                  style={styles.openPill}
                >
                  <AppText bold style={{ color: theme.colors.primary }}>فتح الحساب</AppText>
                </Pressable>
              )}
            </Card>
          );
        }}
        ListEmptyComponent={
          <View style={{ paddingVertical: 18, alignItems: "center" }}>
            <AppText style={{ color: theme.colors.muted }}>لا يوجد عمليات اليوم</AppText>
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
  rowBetween: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  rowCard: {
    paddingVertical: 12,
  },
  openPill: {
    marginTop: 10,
    alignSelf: "flex-start",
    paddingHorizontal: 14,
    height: 36,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
});
