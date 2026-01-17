import React, { useMemo, useState } from "react";
import { View, StyleSheet, Pressable } from "react-native";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import AppInput from "../../components/AppInput";
import AppButton from "../../components/AppButton";
import { theme } from "../../theme/theme";

import { getLedgerMonthlyTotals, getLedgerRangeTotals } from "./ledger.repo";

function fmt(n) {
  const x = Number(n ?? 0);
  return Number.isFinite(x) ? x.toLocaleString() : "0";
}

function parseYMD(s) {
  const v = String(s || "").trim();
  // YYYY-MM-DD
  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(y, mo - 1, d);
  if (Number.isNaN(dt.getTime())) return null;
  return dt;
}

export default function LedgerReportsProScreen({ navigation }) {
  // Monthly
  const now = new Date();
  const [year, setYear] = useState(String(now.getFullYear()));
  const [month, setMonth] = useState(String(now.getMonth() + 1));

  const monthly = useMemo(() => {
    return getLedgerMonthlyTotals({ year: Number(year), month: Number(month) });
  }, [year, month]);

  // Range
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [rangeTotals, setRangeTotals] = useState({ debts: 0, payments: 0, net: 0 });

  const applyRange = () => {
    const s = parseYMD(start);
    const e = parseYMD(end);
    if (!s || !e) {
      alert("أدخل تاريخ صحيح بصيغة YYYY-MM-DD");
      return;
    }
    const res = getLedgerRangeTotals({ startDate: s, endDate: e });
    setRangeTotals(res);
  };

  return (
    <Screen>
      {/* Top */}
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <AppText bold>رجوع</AppText>
        </Pressable>
        <AppText bold style={{ fontSize: 18 }}>تقارير Pro</AppText>
        <View style={{ width: 60 }} />
      </View>

      {/* Monthly */}
      <Card>
        <AppText bold style={{ fontSize: 16 }}>تقرير شهري</AppText>
        <View style={{ height: 10 }} />

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <AppInput label="السنة" value={year} onChangeText={setYear} keyboardType="numeric" placeholder="2026" />
          </View>
          <View style={{ width: 10 }} />
          <View style={{ flex: 1 }}>
            <AppInput label="الشهر (1-12)" value={month} onChangeText={setMonth} keyboardType="numeric" placeholder="1" />
          </View>
        </View>

        <View style={{ height: 12 }} />

        <View style={styles.kpisRow}>
          <View style={styles.kpiBox}>
            <AppText style={styles.muted}>ديون</AppText>
            <AppText bold style={styles.big}>{fmt(monthly.debts)}</AppText>
          </View>
          <View style={styles.kpiBox}>
            <AppText style={styles.muted}>دفعات</AppText>
            <AppText bold style={styles.big}>{fmt(monthly.payments)}</AppText>
          </View>
        </View>

        <View style={{ height: 10 }} />

        <View style={styles.netBox}>
          <AppText style={styles.muted}>الصافي</AppText>
          <AppText bold style={{ fontSize: 22, color: monthly.net > 0 ? theme.colors.danger : theme.colors.success }}>
            {fmt(monthly.net)}
          </AppText>
        </View>
      </Card>

      <View style={{ height: 10 }} />

      {/* Range */}
      <Card>
        <AppText bold style={{ fontSize: 16 }}>فلتر زمني متقدم</AppText>
        <AppText style={[styles.muted, { marginTop: 6 }]}>
          اكتب التاريخ بصيغة: 2026-01-06
        </AppText>

        <View style={{ height: 10 }} />

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <AppInput label="من" value={start} onChangeText={setStart} placeholder="YYYY-MM-DD" />
          </View>
          <View style={{ width: 10 }} />
          <View style={{ flex: 1 }}>
            <AppInput label="إلى" value={end} onChangeText={setEnd} placeholder="YYYY-MM-DD" />
          </View>
        </View>

        <View style={{ height: 12 }} />

        <AppButton title="تطبيق" onPress={applyRange} />

        <View style={{ height: 12 }} />

        <View style={styles.kpisRow}>
          <View style={styles.kpiBox}>
            <AppText style={styles.muted}>ديون</AppText>
            <AppText bold style={styles.big}>{fmt(rangeTotals.debts)}</AppText>
          </View>
          <View style={styles.kpiBox}>
            <AppText style={styles.muted}>دفعات</AppText>
            <AppText bold style={styles.big}>{fmt(rangeTotals.payments)}</AppText>
          </View>
        </View>

        <View style={{ height: 10 }} />

        <View style={styles.netBox}>
          <AppText style={styles.muted}>الصافي</AppText>
          <AppText bold style={{ fontSize: 22, color: rangeTotals.net > 0 ? theme.colors.danger : theme.colors.success }}>
            {fmt(rangeTotals.net)}
          </AppText>
        </View>
      </Card>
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
  muted: { color: theme.colors.muted },
  big: { fontSize: 18 },

  row: { flexDirection: "row-reverse", alignItems: "center" },

  kpisRow: { flexDirection: "row-reverse", gap: 10 },
  kpiBox: {
    flex: 1,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.bg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 12,
    gap: 4,
  },
  netBox: {
    height: 70,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.bg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
});
