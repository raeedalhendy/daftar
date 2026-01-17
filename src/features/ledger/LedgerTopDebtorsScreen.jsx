import React, { useMemo } from "react";
import { View, StyleSheet, Pressable, FlatList } from "react-native";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import { theme } from "../../theme/theme";

import { listLedgerTopDebtors } from "./ledger.repo";

function fmt(n) {
  const x = Number(n ?? 0);
  return Number.isFinite(x) ? x.toLocaleString() : "0";
}

export default function LedgerTopDebtorsScreen({ navigation }) {
  const data = useMemo(() => listLedgerTopDebtors({ limit: 10 }), []);

  return (
    <Screen>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <AppText bold>رجوع</AppText>
        </Pressable>
        <AppText bold style={{ fontSize: 18 }}>أكبر 10 ديون</AppText>
        <View style={{ width: 60 }} />
      </View>

      <FlatList
        data={data}
        keyExtractor={(x) => x.uuid}
        contentContainerStyle={{ gap: 10, paddingBottom: 20 }}
        renderItem={({ item, index }) => (
          <Card style={{ paddingVertical: 12 }}>
            <View style={styles.rowBetween}>
              <AppText bold style={{ flex: 1 }} numberOfLines={1}>
                #{index + 1} • {item.name}
              </AppText>
              <AppText bold style={{ color: theme.colors.danger, fontSize: 16 }}>
                {fmt(item.balance)}
              </AppText>
            </View>

            <View style={[styles.rowBetween, { marginTop: 6 }]}>
              <AppText style={{ color: theme.colors.muted }}>
                ديون: {fmt(item.debts)} | دفعات: {fmt(item.payments)}
              </AppText>

              <Pressable
                onPress={() => navigation.navigate("LedgerCustomerAccount", { uuid: item.uuid })}
                style={styles.openPill}
              >
                <AppText bold style={{ color: theme.colors.primary }}>فتح الحساب</AppText>
              </Pressable>
            </View>
          </Card>
        )}
        ListEmptyComponent={
          <View style={{ paddingVertical: 18, alignItems: "center" }}>
            <AppText style={{ color: theme.colors.muted }}>لا يوجد ديون</AppText>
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
  openPill: {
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
