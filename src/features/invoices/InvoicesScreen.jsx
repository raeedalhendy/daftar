import React, { useMemo, useState, useCallback } from "react";
import { View, FlatList, Pressable, StyleSheet } from "react-native";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import AppButton from "../../components/AppButton";

import { listInvoices } from "./invoices.repo";
import { theme } from "../../theme/theme";

function fmtMoney(n) {
  const x = Number(n ?? 0);
  return Number.isFinite(x) ? x.toLocaleString() : "0";
}

function isPaid(inv) {
  return inv?.payment_status === "PAID";
}

export default function InvoicesScreen({ navigation }) {
  const [refresh, setRefresh] = useState(0);

  // ✅ view mode: ALL | UNPAID | PAID
  const [tab, setTab] = useState("ALL");

  const all = useMemo(() => listInvoices({ limit: 200 }), [refresh]);

  const paid = useMemo(() => all.filter(isPaid), [all]);
  const unpaid = useMemo(() => all.filter((x) => !isPaid(x)), [all]);

  // ✅ build ONE flat list data (no nested lists)
  const rows = useMemo(() => {
    // If user wants just one group:
    if (tab === "PAID") {
      return [
        { type: "SECTION", id: "sec-paid", title: `مدفوعة (${paid.length})` },
        ...paid.map((x) => ({ type: "INVOICE", id: x.uuid, invoice: x })),
      ];
    }

    if (tab === "UNPAID") {
      return [
        { type: "SECTION", id: "sec-unpaid", title: `غير مدفوعة (${unpaid.length})` },
        ...unpaid.map((x) => ({ type: "INVOICE", id: x.uuid, invoice: x })),
      ];
    }

    // ALL -> both sections
    const out = [];

    out.push({ type: "SECTION", id: "sec-unpaid", title: `غير مدفوعة (${unpaid.length})` });
    for (const x of unpaid) out.push({ type: "INVOICE", id: x.uuid, invoice: x });

    out.push({ type: "SECTION", id: "sec-paid", title: `مدفوعة (${paid.length})` });
    for (const x of paid) out.push({ type: "INVOICE", id: x.uuid, invoice: x });

    return out;
  }, [tab, paid, unpaid]);

  const openNew = useCallback(() => {
    navigation.navigate("DistributorInvoiceCreate");
  }, [navigation]);

  const openInvoice = useCallback(
    (uuid) => navigation.navigate("DistributorInvoiceDetails", { invoice_uuid: uuid }),
    [navigation]
  );

  const renderInvoiceCard = (item) => {
    const inv = item.invoice;
    const paidFlag = isPaid(inv);

    return (
      <Pressable onPress={() => openInvoice(inv.uuid)} style={{ marginBottom: 10 }}>
        <Card style={{ paddingVertical: 12 }}>
          <View style={styles.rowTop}>
            <AppText bold style={{ fontSize: 16, flex: 1 }} numberOfLines={1}>
              {inv.customer_name?.trim() ? inv.customer_name : "بدون زبون"}
            </AppText>

            <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 8 }}>
              <View style={[styles.statusPill, paidFlag ? styles.statusPaid : styles.statusUnpaid]}>
                <AppText bold style={{ color: "#fff", fontSize: 12 }}>
                  {paidFlag ? "مدفوعة" : inv.payment_status === "PARTIAL" ? "جزئي" : "غير مدفوعة"}
                </AppText>
              </View>

              <AppText style={{ color: theme.colors.muted }}>
                {inv.customer_type === "WHOLESALE" ? "جملة" : "تجزئة"}
              </AppText>
            </View>
          </View>

          <View style={styles.rowBottom}>
            <AppText style={{ color: theme.colors.muted }}>
              {new Date(inv.created_at).toLocaleString()}
            </AppText>

            <AppText bold style={{ fontSize: 16 }}>
              {fmtMoney(inv.total)}
            </AppText>
          </View>

          {/* ✅ show paid amount (nice) */}
          <View style={styles.rowBottom2}>
            <AppText style={{ color: theme.colors.muted }}>
              المدفوع: {fmtMoney(inv.paid_amount ?? 0)}
            </AppText>
            <AppText style={{ color: theme.colors.muted }}>
              المتبقي: {fmtMoney(Number(inv.total ?? 0) - Number(inv.paid_amount ?? 0))}
            </AppText>
          </View>
        </Card>
      </Pressable>
    );
  };

  return (
    <Screen>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <AppText bold style={styles.title}>الفواتير</AppText>
          <AppText style={styles.subtitle}>بيع سريع + حفظ محلي</AppText>
        </View>

        <Pressable onPress={openNew} style={styles.addPill}>
          <AppText bold style={styles.addPillText}>+ فاتورة</AppText>
        </Pressable>
      </View>

      {/* Tabs (ALL / UNPAID / PAID) */}
      <View style={styles.tabsRow}>
        <Pressable
          onPress={() => setTab("ALL")}
          style={[styles.tabPill, tab === "ALL" && styles.tabPillActive]}
        >
          <AppText bold style={[styles.tabText, tab === "ALL" && styles.tabTextActive]}>
            الكل
          </AppText>
        </Pressable>

        <Pressable
          onPress={() => setTab("UNPAID")}
          style={[styles.tabPill, tab === "UNPAID" && styles.tabPillActive]}
        >
          <AppText bold style={[styles.tabText, tab === "UNPAID" && styles.tabTextActive]}>
            غير مدفوعة
          </AppText>
        </Pressable>

        <Pressable
          onPress={() => setTab("PAID")}
          style={[styles.tabPill, tab === "PAID" && styles.tabPillActive]}
        >
          <AppText bold style={[styles.tabText, tab === "PAID" && styles.tabTextActive]}>
            مدفوعة
          </AppText>
        </Pressable>
      </View>

      {/* ✅ ONE FlatList only (No nesting, no ScrollView) */}
      <FlatList
        data={rows}
        keyExtractor={(x) => x.id}
        contentContainerStyle={{ paddingBottom: 90 }}
        renderItem={({ item }) => {
          if (item.type === "SECTION") {
            return (
              <View style={styles.sectionHeader}>
                <AppText bold style={{ fontSize: 16 }}>
                  {item.title}
                </AppText>
              </View>
            );
          }

          return renderInvoiceCard(item);
        }}
        ListEmptyComponent={
          <View style={{ paddingTop: 30, alignItems: "center" }}>
            <AppText style={{ color: theme.colors.muted }}>لا يوجد فواتير بعد</AppText>
          </View>
        }
      />

      {/* Bottom action */}
      <View style={styles.bottomBar}>
        <AppButton title="إنشاء فاتورة جديدة" onPress={openNew} />
      </View>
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

  addPill: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 14,
    height: 40,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  addPillText: { color: "#fff" },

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

  sectionHeader: {
    paddingVertical: 10,
    paddingHorizontal: 6,
  },

  rowTop: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  rowBottom: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    marginTop: 8,
    alignItems: "center",
  },
  rowBottom2: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    marginTop: 8,
    alignItems: "center",
  },

  statusPill: {
    paddingHorizontal: 10,
    height: 28,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  statusPaid: {
    backgroundColor: theme.colors.success ?? "#16a34a",
  },
  statusUnpaid: {
    backgroundColor: theme.colors.danger ?? "#dc2626",
  },

  bottomBar: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 16,
  },
});
