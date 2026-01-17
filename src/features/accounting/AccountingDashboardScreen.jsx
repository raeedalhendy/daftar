import React, { useMemo, useState } from "react";
import { View, StyleSheet, Pressable } from "react-native";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import AppButton from "../../components/AppButton";
import { theme } from "../../theme/theme";

import { getAccountingSummary } from "./accounting.repo";

function fmt(n) {
  const x = Number(n ?? 0);
  return Number.isFinite(x) ? x.toLocaleString() : "0";
}

export default function AccountingDashboardScreen({ navigation }) {
  const [refresh, setRefresh] = useState(0);
  const summary = useMemo(() => getAccountingSummary(), [refresh]);

  return (
    <Screen>
      {/* Top bar */}
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <AppText bold>رجوع</AppText>
        </Pressable>
        <AppText bold style={{ fontSize: 18 }}>نظرة عامة</AppText>
        <View style={{ width: 60 }} />
      </View>

      <Card>
        <AppText style={{ color: theme.colors.muted }}>إجمالي المدين</AppText>
        <AppText bold style={styles.big}>{fmt(summary.debit)}</AppText>

        <View style={{ height: 10 }} />

        <AppText style={{ color: theme.colors.muted }}>إجمالي الدائن</AppText>
        <AppText bold style={styles.big}>{fmt(summary.credit)}</AppText>

        <View style={{ height: 12 }} />

        <View style={styles.netBox}>
          <AppText style={{ color: theme.colors.muted }}>الفرق (مدين - دائن)</AppText>
          <AppText
            bold
            style={{
              fontSize: 22,
              color: summary.diff >= 0 ? theme.colors.danger : theme.colors.success,
            }}
          >
            {fmt(summary.diff)}
          </AppText>
        </View>

        <View style={{ height: 12 }} />

        <AppButton title="إضافة قيد جديد" onPress={() => navigation.navigate("AccountingJournal")} />
      </Card>

      <View style={{ height: 10 }} />

      <Card>
        <AppText bold style={{ fontSize: 16 }}>اختصارات</AppText>
        <View style={{ height: 10 }} />
        <AppButton title="تحديث" variant="outline" onPress={() => setRefresh((x) => x + 1)} />
      </Card>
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
  big: { fontSize: 20, marginTop: 4 },
  netBox: {
    height: 72,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.bg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
});
