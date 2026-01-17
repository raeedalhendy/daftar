import React, { useMemo, useState } from "react";
import { View, StyleSheet, Pressable, FlatList, Modal, Alert } from "react-native";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import AppInput from "../../components/AppInput";
import AppButton from "../../components/AppButton";
import ProLock from "../../components/ProLock";

import { theme } from "../../theme/theme";
import { getPlan, entitlements } from "../../utils/entitlements";

import { getCustomer } from "./customers.repo";
import { listInvoicesByCustomer } from "../invoices/invoices.repo";
import {
  listPaymentsByCustomer,
  createPayment,
  softDeletePayment,
} from "../payments/payments.repo";

function fmtMoney(n) {
  const x = Number(n ?? 0);
  return Number.isFinite(x) ? x.toLocaleString() : "0";
}

export default function CustomerAccountScreen({ navigation, route }) {
  const uuid = route?.params?.uuid;

  const [refresh, setRefresh] = useState(0);

  // ✅ plan/caps
  const plan = useMemo(getPlan, []);
  const caps = useMemo(() => entitlements(plan), [plan]);

  // ✅ data
  const customer = useMemo(() => (uuid ? getCustomer(uuid) : null), [uuid, refresh]);
  const invoices = useMemo(() => (uuid ? listInvoicesByCustomer(uuid) : []), [uuid, refresh]);
  const payments = useMemo(() => (uuid ? listPaymentsByCustomer(uuid) : []), [uuid, refresh]);

  // totals
  const totalInvoices = useMemo(
    () => invoices.reduce((s, x) => s + Number(x.total ?? 0), 0),
    [invoices]
  );
  const totalPayments = useMemo(
    () => payments.reduce((s, x) => s + Number(x.amount ?? 0), 0),
    [payments]
  );
  const balance = useMemo(() => totalInvoices - totalPayments, [totalInvoices, totalPayments]);

  // payment modal
  const [payModal, setPayModal] = useState(false);
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");

  const submitPayment = () => {
    const n = Number(String(amount).replace(",", "."));
    if (!Number.isFinite(n) || n <= 0) {
      Alert.alert("تنبيه", "أدخل مبلغ صحيح");
      return;
    }

    createPayment({
      customer_uuid: uuid,
      invoice_uuid: null, // ✅ دفعة عامة على الحساب
      amount: n,
      method: null,
      notes: notes.trim() || null,
    });

    setAmount("");
    setNotes("");
    setPayModal(false);
    setRefresh((x) => x + 1);
  };

  // ======================================================
  // 🔒 PRO GATE: هذه الصفحة Pro (الحسابات والديون)
  // ======================================================
  if (!caps.canDebt) {
    return (
      <Screen>
        <View style={styles.topBar}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
            <AppText bold>رجوع</AppText>
          </Pressable>
          <AppText bold style={{ fontSize: 18 }}>حساب الزبون</AppText>
          <View style={{ width: 60 }} />
        </View>

        <ProLock
          title="الحسابات والديون (Pro)"
          subtitle="هذه الميزة متاحة في خطة Pro لإدارة الديون والدفعات."
        />
      </Screen>
    );
  }

  // ✅ حماية إذا uuid غير موجود (حتى ما ترجع مشكلة "الزبون غير موجود")
  if (!uuid || !customer) {
    return (
      <Screen>
        <View style={styles.topBar}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
            <AppText bold>رجوع</AppText>
          </Pressable>
          <AppText bold style={{ fontSize: 18 }}>حساب الزبون</AppText>
          <View style={{ width: 60 }} />
        </View>

        <Card>
          <AppText bold style={{ fontSize: 16 }}>الزبون غير موجود</AppText>
          <AppText style={{ color: theme.colors.muted, marginTop: 6 }}>
            السبب: لم يتم إرسال uuid عند فتح صفحة الحساب.
          </AppText>
        </Card>
      </Screen>
    );
  }

  return (
    <Screen>
      {/* Top bar */}
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <AppText bold>رجوع</AppText>
        </Pressable>
        <AppText bold style={{ fontSize: 18 }} numberOfLines={1}>
          حساب: {customer.name}
        </AppText>
        <View style={{ width: 60 }} />
      </View>

      {/* Summary */}
      <Card>
        <View style={styles.summaryRow}>
          <View style={{ flex: 1 }}>
            <AppText style={styles.muted}>إجمالي الفواتير</AppText>
            <AppText bold style={styles.big}>{fmtMoney(totalInvoices)}</AppText>
          </View>
          <View style={{ flex: 1 }}>
            <AppText style={styles.muted}>إجمالي الدفعات</AppText>
            <AppText bold style={styles.big}>{fmtMoney(totalPayments)}</AppText>
          </View>
        </View>

        <View style={{ height: 12 }} />

        <View style={styles.balanceBox}>
          <AppText style={styles.muted}>الرصيد</AppText>
          <AppText
            bold
            style={{
              fontSize: 22,
              color: balance > 0 ? theme.colors.danger : theme.colors.success,
            }}
          >
            {fmtMoney(balance)}
          </AppText>
        </View>

        <View style={{ height: 12 }} />

        <AppButton title="إضافة دفعة" onPress={() => setPayModal(true)} />
      </Card>

      <View style={{ height: 10 }} />

      {/* Invoices */}
      <Card>
        <AppText bold style={{ fontSize: 16 }}>فواتير الزبون</AppText>
        <View style={{ height: 10 }} />

        <FlatList
          data={invoices}
          keyExtractor={(x) => x.uuid}
          contentContainerStyle={{ gap: 10, paddingBottom: 10 }}
          renderItem={({ item }) => (
            <View style={styles.rowItem}>
              <View style={styles.rowBetween}>
                <AppText bold style={{ flex: 1 }} numberOfLines={1}>
                  {new Date(item.created_at).toLocaleString()}
                </AppText>
                <AppText style={styles.muted}>
                  {item.payment_status === "PAID"
                    ? "مدفوعة"
                    : item.payment_status === "PARTIAL"
                    ? "جزئي"
                    : "غير مدفوعة"}
                </AppText>
              </View>

              <View style={styles.rowBetween}>
                <AppText style={styles.muted}>الإجمالي: {fmtMoney(item.total)}</AppText>
                <AppText style={styles.muted}>المدفوع: {fmtMoney(item.paid_amount)}</AppText>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={{ paddingVertical: 14, alignItems: "center" }}>
              <AppText style={styles.muted}>لا توجد فواتير</AppText>
            </View>
          }
        />
      </Card>

      <View style={{ height: 10 }} />

      {/* Payments */}
      <Card>
        <AppText bold style={{ fontSize: 16 }}>الدفعات</AppText>
        <View style={{ height: 10 }} />

        <FlatList
          data={payments}
          keyExtractor={(x) => x.uuid}
          contentContainerStyle={{ gap: 10, paddingBottom: 30 }}
          renderItem={({ item }) => (
            <View style={styles.rowItem}>
              <View style={styles.rowBetween}>
                <AppText bold style={{ flex: 1 }} numberOfLines={1}>
                  {new Date(item.created_at).toLocaleString()}
                </AppText>

                <Pressable
                  onPress={() => {
                    Alert.alert("تأكيد", "حذف الدفعة؟", [
                      { text: "إلغاء", style: "cancel" },
                      {
                        text: "حذف",
                        style: "destructive",
                        onPress: () => {
                          softDeletePayment(item.uuid);
                          setRefresh((x) => x + 1);
                        },
                      },
                    ]);
                  }}
                  style={styles.delBtn}
                >
                  <AppText bold style={{ color: theme.colors.danger }}>حذف</AppText>
                </Pressable>
              </View>

              <View style={styles.rowBetween}>
                <AppText style={styles.muted}>{item.notes || ""}</AppText>
                <AppText bold style={{ fontSize: 16 }}>{fmtMoney(item.amount)}</AppText>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={{ paddingVertical: 14, alignItems: "center" }}>
              <AppText style={styles.muted}>لا توجد دفعات</AppText>
            </View>
          }
        />
      </Card>

      {/* Payment Modal */}
      <Modal visible={payModal} animationType="slide" onRequestClose={() => setPayModal(false)}>
        <Screen>
          <View style={styles.modalTop}>
            <Pressable onPress={() => setPayModal(false)} style={styles.backBtn}>
              <AppText bold>رجوع</AppText>
            </Pressable>
            <AppText bold style={{ fontSize: 18 }}>إضافة دفعة</AppText>
            <View style={{ width: 60 }} />
          </View>

          <Card>
            <AppInput
              label="المبلغ"
              value={amount}
              onChangeText={setAmount}
              placeholder="مثال: 50000"
              keyboardType="numeric"
            />
            <View style={{ height: 10 }} />
            <AppInput
              label="ملاحظات (اختياري)"
              value={notes}
              onChangeText={setNotes}
              placeholder="مثال: دفعة على الحساب"
            />
            <View style={{ height: 12 }} />
            <AppButton title="حفظ الدفعة" onPress={submitPayment} />
          </Card>
        </Screen>
      </Modal>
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

  summaryRow: {
    flexDirection: "row-reverse",
    gap: 10,
  },
  balanceBox: {
    height: 70,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.bg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },

  rowItem: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.bg,
    borderRadius: theme.radius.md,
    padding: 12,
    gap: 6,
  },
  rowBetween: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },

  delBtn: {
    paddingHorizontal: 10,
    height: 34,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },

  modalTop: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
});
