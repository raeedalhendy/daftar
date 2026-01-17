import React, { useCallback, useEffect, useMemo, useState } from "react";
import { View, StyleSheet, Pressable, ScrollView, Alert } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import DateTimePickerModal from "react-native-modal-datetime-picker";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import AppButton from "../../components/AppButton";
import ProLock from "../../components/ProLock";
import { theme } from "../../theme/theme";

import { getPlan } from "../../utils/entitlements";
import { p_reportAllProjects, p_reportAllProjectsRange } from "./projects.repo";

function sum(rows, key) {
  let s = 0;
  for (const r of rows || []) s += Number(r?.[key] || 0);
  return s;
}

function formatYMD(d) {
  if (!d) return "";
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function startOfDayISO(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x.toISOString();
}

function endOfDayISO(d) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x.toISOString();
}

function DateChip({ label, value, onPress }) {
  return (
    <Pressable onPress={onPress} style={{ flex: 1 }}>
      <Card style={styles.dateChip}>
        <AppText style={{ color: theme.colors.muted, fontSize: 12 }}>{label}</AppText>
        <AppText bold style={{ marginTop: 6, fontSize: 16 }}>
          {value || "اختر تاريخ"}
        </AppText>
      </Card>
    </Pressable>
  );
}

function ReportRow({ item, onPress }) {
  return (
    <Pressable onPress={onPress}>
      <Card style={styles.rowCard}>
        <View style={styles.rowTop}>
          <View style={styles.iconWrap}>
            <MaterialCommunityIcons name="home-city" size={20} color="#fff" />
          </View>

          <View style={{ flex: 1 }}>
            <AppText bold numberOfLines={1} style={{ fontSize: 16 }}>
              {item.title}
            </AppText>
            <AppText style={{ color: theme.colors.muted, marginTop: 4 }} numberOfLines={1}>
              {item.client_name ? `العميل: ${item.client_name}` : "بدون عميل"}{" "}
              {item.location ? `• ${item.location}` : ""}
            </AppText>
          </View>

          <Ionicons name="chevron-back" size={18} color={theme.colors.muted} />
        </View>

        <View style={styles.miniGrid}>
          <View style={styles.miniBox}>
            <AppText style={styles.miniLabel}>مصاريف</AppText>
            <AppText bold>{Number(item.total_expenses || 0)}</AppText>
          </View>
          <View style={styles.miniBox}>
            <AppText style={styles.miniLabel}>دفعات</AppText>
            <AppText bold>{Number(item.total_payments || 0)}</AppText>
          </View>
          <View style={styles.miniBox}>
            <AppText style={styles.miniLabel}>الصافي</AppText>
            <AppText bold>{Number(item.net || 0)}</AppText>
          </View>
        </View>
      </Card>
    </Pressable>
  );
}

export default function ProjectsReportsScreen({ navigation }) {
  const plan = useMemo(getPlan, []);
  const isPro = String(plan || "").toUpperCase() === "PRO";

  const [rows, setRows] = useState([]);

  // ✅ بدل string: نخزن Date objects
  const [fromDate, setFromDate] = useState(null);
  const [toDate, setToDate] = useState(null);

  // مودال pickers
  const [pickFromOpen, setPickFromOpen] = useState(false);
  const [pickToOpen, setPickToOpen] = useState(false);

  const totals = useMemo(() => {
    const total_expenses = sum(rows, "total_expenses");
    const total_payments = sum(rows, "total_payments");
    return { total_expenses, total_payments, net: total_payments - total_expenses };
  }, [rows]);

  const loadAll = useCallback(() => {
    setRows(p_reportAllProjects() || []);
  }, []);

  const applyRange = useCallback(() => {
    if (!fromDate || !toDate) {
      Alert.alert("تنبيه", "اختر تاريخ (من) و(إلى)");
      return;
    }
    if (fromDate > toDate) {
      Alert.alert("تنبيه", "تاريخ (من) يجب أن يكون قبل (إلى)");
      return;
    }

    const fromISO = startOfDayISO(fromDate);
    const toISO = endOfDayISO(toDate);

    setRows(p_reportAllProjectsRange(fromISO, toISO) || []);
  }, [fromDate, toDate]);

  const clearRange = useCallback(() => {
    setFromDate(null);
    setToDate(null);
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    loadAll();
    const unsub = navigation.addListener("focus", loadAll);
    return unsub;
  }, [navigation, loadAll]);

  const goProject = useCallback(
    (uuid) => navigation.navigate("ProjectDetails", { uuid }),
    [navigation]
  );

  return (
    <Screen>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-forward" size={18} color={theme.colors.text} />
        </Pressable>

        <AppText bold style={{ fontSize: 18 }}>تقارير المشاريع</AppText>

        <View style={{ width: 44 }} />
      </View>

      {/* Totals */}
      <Card style={styles.totalCard}>
        <View style={styles.totalRow}>
          <View style={styles.totalIcon}>
            <Ionicons name="stats-chart" size={18} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <AppText style={{ color: theme.colors.muted }}>إجمالي كل المشاريع</AppText>
            <View style={{ marginTop: 8, flexDirection: "row-reverse", gap: 10 }}>
              <AppText bold>مصاريف: {Number(totals.total_expenses)}</AppText>
              <AppText bold>دفعات: {Number(totals.total_payments)}</AppText>
              <AppText bold>صافي: {Number(totals.net)}</AppText>
            </View>
          </View>
        </View>
      </Card>

      <View style={{ height: 10 }} />

      {/* PRO date range */}
      {isPro ? (
        <Card style={styles.filterCard}>
          <AppText bold style={{ fontSize: 15 }}>فلترة زمنية (PRO)</AppText>

          <View style={{ height: 10 }} />

          <View style={styles.filterRow}>
            <DateChip label="من" value={formatYMD(fromDate)} onPress={() => setPickFromOpen(true)} />
            <DateChip label="إلى" value={formatYMD(toDate)} onPress={() => setPickToOpen(true)} />
          </View>

          <View style={{ height: 10 }} />
          <AppButton title="تطبيق الفلترة" onPress={applyRange} />
          <View style={{ height: 8 }} />
          <AppButton title="إلغاء الفلترة" onPress={clearRange} />
        </Card>
      ) : (
        <ProLock title="فلترة زمنية (Pro)" subtitle="فعّل Pro لتصفية التقارير بتاريخ (من/إلى)." />
      )}

      {/* ✅ مودالات اختيار التاريخ */}
      <DateTimePickerModal
        isVisible={pickFromOpen}
        mode="date"
        date={fromDate || new Date()}
        onConfirm={(d) => {
          setPickFromOpen(false);
          setFromDate(d);
          // خيار لطيف: إذا toDate أصغر، عدّلها تلقائياً
          if (toDate && d > toDate) setToDate(d);
        }}
        onCancel={() => setPickFromOpen(false)}
        confirmTextIOS="تم"
        cancelTextIOS="إلغاء"
      />

      <DateTimePickerModal
        isVisible={pickToOpen}
        mode="date"
        minimumDate={fromDate || undefined}
        date={toDate || fromDate || new Date()}
        onConfirm={(d) => {
          setPickToOpen(false);
          setToDate(d);
        }}
        onCancel={() => setPickToOpen(false)}
        confirmTextIOS="تم"
        cancelTextIOS="إلغاء"
      />

      <View style={{ height: 10 }} />

      <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
        {rows?.length ? (
          <View style={{ gap: 10 }}>
            {rows.map((x) => (
              <ReportRow key={x.uuid} item={x} onPress={() => goProject(x.uuid)} />
            ))}
          </View>
        ) : (
          <Card style={styles.empty}>
            <AppText style={{ color: theme.colors.muted }}>لا يوجد بيانات لعرضها.</AppText>
          </Card>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
    direction: "rtl",
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },

  totalCard: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 12,
  },
  totalRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
  },
  totalIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: theme.colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },

  filterCard: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 12,
  },
  filterRow: {
    flexDirection: "row-reverse",
    gap: 10,
  },

  dateChip: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },

  rowCard: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 12,
  },
  rowTop: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: "#111827",
    alignItems: "center",
    justifyContent: "center",
  },

  miniGrid: {
    flexDirection: "row-reverse",
    gap: 10,
    marginTop: 12,
  },
  miniBox: {
    flex: 1,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 14,
    padding: 10,
    backgroundColor: "#EEF2FF",
  },
  miniLabel: {
    color: theme.colors.muted,
    marginBottom: 4,
  },

  empty: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 14,
  },
});
