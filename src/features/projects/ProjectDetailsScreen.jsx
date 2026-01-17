import React, { useCallback, useEffect, useMemo, useState } from "react";
import { View, StyleSheet, Pressable, Alert, ScrollView } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import AppButton from "../../components/AppButton";
import { theme } from "../../theme/theme";
import ProLock from "../../components/ProLock";
import { getPlan } from "../../utils/entitlements";
import { p_getProject, p_getProjectSummary, p_listExpenses, p_listPayments } from "./projects.repo";

function MoneyCard({ title, value, icon }) {
  return (
    <Card style={styles.moneyCard}>
      <View style={styles.moneyRow}>
        <View style={styles.moneyIcon}>{icon}</View>
        <View style={{ flex: 1 }}>
          <AppText style={{ color: theme.colors.muted }}>{title}</AppText>
          <AppText bold style={{ fontSize: 18, marginTop: 4 }}>
            {Number(value || 0)}
          </AppText>
        </View>
      </View>
    </Card>
  );
}

function TxRow({ title, subtitle, amount }) {
  return (
    <View style={styles.txRow}>
      <View style={{ flex: 1 }}>
        <AppText bold numberOfLines={1}>
          {title}
        </AppText>
        {!!subtitle && (
          <AppText style={{ color: theme.colors.muted, marginTop: 3 }} numberOfLines={1}>
            {subtitle}
          </AppText>
        )}
      </View>
      <AppText bold>{Number(amount || 0)}</AppText>
    </View>
  );
}

export default function ProjectDetailsScreen({ navigation, route }) {
  const uuid = route?.params?.uuid;

  const [project, setProject] = useState(null);
  const [summary, setSummary] = useState({ total_expenses: 0, total_payments: 0, net: 0 });
  const [expenses, setExpenses] = useState([]);
  const [payments, setPayments] = useState([]);

  const load = useCallback(() => {
    if (!uuid) return;
    setProject(p_getProject(uuid));
    setSummary(p_getProjectSummary(uuid));
    setExpenses(p_listExpenses(uuid));
    setPayments(p_listPayments(uuid));
  }, [uuid]);

  const plan = useMemo(getPlan, []);
const isPro = String(plan || "").toUpperCase() === "PRO";
  useEffect(() => {
    load();
    const unsub = navigation.addListener("focus", load);
    return unsub;
  }, [navigation, load]);

  const netLabel = useMemo(() => {
    const n = Number(summary?.net || 0);
    if (n > 0) return "ربح";
    if (n < 0) return "خسارة";
    return "متعادل";
  }, [summary]);

 const goAddExpense = useCallback(() => {
  navigation.navigate("ProjectExpenseForm", { project_uuid: uuid });
}, [uuid, navigation]);

const goAddPayment = useCallback(() => {
  navigation.navigate("ProjectPaymentForm", { project_uuid: uuid });
}, [uuid, navigation]);

const goExport = useCallback(() => {
  navigation.navigate("ProjectsExport", { project_uuid: uuid });
}, [navigation, uuid]);
  return (
    <Screen>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-forward" size={18} color={theme.colors.text} />
        </Pressable>

        <View style={{ flex: 1 }}>
          <AppText bold style={{ fontSize: 18 }} numberOfLines={1}>
            {project?.title || "تفاصيل المشروع"}
          </AppText>
          <AppText style={{ color: theme.colors.muted, marginTop: 4 }} numberOfLines={1}>
            {project?.client_name ? `العميل: ${project.client_name}` : "بدون عميل"}{" "}
            {project?.location ? `• ${project.location}` : ""}
          </AppText>
        </View>

        <View style={{ width: 44 }} />
      </View>

      <View style={styles.moneyGrid}>
        <MoneyCard
          title="إجمالي المصاريف"
          value={summary.total_expenses}
          icon={<MaterialCommunityIcons name="cash-minus" size={20} color="#fff" />}
        />
        <MoneyCard
          title="إجمالي الدفعات"
          value={summary.total_payments}
          icon={<MaterialCommunityIcons name="cash-plus" size={20} color="#fff" />}
        />
      </View>

      <Card style={styles.netCard}>
        <View style={styles.netRow}>
          <View style={styles.netIcon}>
            <Ionicons name="calculator" size={20} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <AppText style={{ color: theme.colors.muted }}>{`الصافي (${netLabel})`}</AppText>
            <AppText bold style={{ fontSize: 20, marginTop: 4 }}>
              {Number(summary.net || 0)}
            </AppText>
          </View>
        </View>
      </Card>

      <View style={{ height: 10 }} />

      <View style={styles.actionsRow}>
        <AppButton title="إضافة مصروف" onPress={goAddExpense} />
        <View style={{ width: 10 }} />
        <AppButton title="إضافة دفعى واردة" onPress={goAddPayment} />
        {isPro ? (
            <AppButton title="تصدير PDF (PRO)" onPress={goExport} />
            ) : (
            <ProLock title="تصدير PDF (Pro)" subtitle="فعّل Pro لتصدير تقرير المشروع PDF." />
            )}
      </View>
      

      <View style={{ height: 12 }} />

      <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
        <Card style={styles.section}>
          <AppText bold style={{ fontSize: 16 }}>
            آخر المصاريف
          </AppText>

          <View style={{ height: 10 }} />

          {expenses?.length ? (
            <View style={{ gap: 10 }}>
              {expenses.slice(0, 6).map((x) => (
                <TxRow
                  key={x.uuid}
                  title={x.category || "مصروف"}
                  subtitle={x.vendor_name || x.notes || ""}
                  amount={x.amount}
                />
              ))}
            </View>
          ) : (
            <AppText style={{ color: theme.colors.muted }}>لا يوجد مصاريف بعد.</AppText>
          )}
        </Card>

        <View style={{ height: 10 }} />

        <Card style={styles.section}>
          <AppText bold style={{ fontSize: 16 }}>
            آخر الدفعات
          </AppText>

          <View style={{ height: 10 }} />

          {payments?.length ? (
            <View style={{ gap: 10 }}>
              {payments.slice(0, 6).map((x) => (
                <TxRow
                  key={x.uuid}
                  title={x.method || "دفعة"}
                  subtitle={x.notes || ""}
                  amount={x.amount}
                />
              ))}
            </View>
          ) : (
            <AppText style={{ color: theme.colors.muted }}>لا يوجد دفعات بعد.</AppText>
          )}
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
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

  moneyGrid: {
    flexDirection: "row-reverse",
    gap: 10,
  },
  moneyCard: {
    flex: 1,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  moneyRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
  },
  moneyIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: "#111827",
    alignItems: "center",
    justifyContent: "center",
  },

  netCard: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  netRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
  },
  netIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: theme.colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },

  actionsRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap:5,
    flexWrap:"wrap",
    justifyContent:"center"
  },

  section: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: 14,
    paddingHorizontal: 12,
  },
  txRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
});
