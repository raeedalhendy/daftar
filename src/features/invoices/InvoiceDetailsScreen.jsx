import React, { useMemo, useState, useCallback } from "react";
import { View, StyleSheet, Pressable, FlatList, Alert, Modal } from "react-native";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import AppButton from "../../components/AppButton";
import AppInput from "../../components/AppInput";
import { theme } from "../../theme/theme";

import { getInvoice, listInvoiceLines, softDeleteInvoice } from "./invoices.repo";
import { listPaymentsByInvoice, createPayment, softDeletePayment } from "../payments/payments.repo";

function fmtMoney(n) {
  const x = Number(n ?? 0);
  return Number.isFinite(x) ? x.toLocaleString() : "0";
}

export default function InvoiceDetailsScreen({ navigation, route }) {
  const uuid = route?.params?.invoice_uuid;
  const [refresh, setRefresh] = useState(0);

  // ✅ invoice + lines + payments
  const inv = useMemo(() => (uuid ? getInvoice(uuid) : null), [uuid, refresh]);
  const lines = useMemo(() => (uuid ? listInvoiceLines(uuid) : []), [uuid, refresh]);
  const payments = useMemo(() => (uuid ? listPaymentsByInvoice(uuid) : []), [uuid, refresh]);

  // ✅ payment modal state
  const [payModal, setPayModal] = useState(false);
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");

  const remaining = useMemo(() => {
    const total = Number(inv?.total ?? 0);
    const paid = Number(inv?.paid_amount ?? 0);
    const r = total - paid;
    return r > 0 ? r : 0;
  }, [inv?.total, inv?.paid_amount]);

  const onDeleteInvoice = useCallback(() => {
    Alert.alert("تأكيد", "حذف الفاتورة؟", [
      { text: "إلغاء", style: "cancel" },
      {
        text: "حذف",
        style: "destructive",
        onPress: () => {
          softDeleteInvoice(uuid);
          navigation.goBack();
        },
      },
    ]);
  }, [navigation, uuid]);

  const submitPayment = useCallback(() => {
    if (!inv) return;

    // لازم الفاتورة مرتبطة بزبون حتى نسجل دفعة
    if (!inv.customer_uuid) {
      Alert.alert("تنبيه", "لا يمكن إضافة دفعة لفاتورة بدون زبون. اختر زبون للفاتورة أولاً.");
      return;
    }

    const n = Number(String(amount).replace(",", "."));
    if (!Number.isFinite(n) || n <= 0) {
      Alert.alert("تنبيه", "أدخل مبلغ صحيح");
      return;
    }

    // اختياري: منع دفع أكبر من المتبقي (ممكن تلغيه لو بدك سماح)
    if (n > remaining + 0.000001) {
      Alert.alert("تنبيه", `المتبقي هو ${fmtMoney(remaining)}. لا يمكن إدخال مبلغ أكبر.`);
      return;
    }

    try {
      createPayment({
        customer_uuid: inv.customer_uuid,
        invoice_uuid: inv.uuid,
        amount: n,
        method: null,
        notes: notes.trim() || null,
      });

      setAmount("");
      setNotes("");
      setPayModal(false);
      setRefresh((x) => x + 1);
    } catch (e) {
      const msg = String(e?.message || "");
      if (msg === "INVALID_AMOUNT") {
        Alert.alert("تنبيه", "أدخل مبلغ صحيح");
        return;
      }
      Alert.alert("خطأ", "حدث خطأ أثناء حفظ الدفعة");
    }
  }, [inv, amount, notes, remaining]);

  const deletePayment = useCallback((payment_uuid) => {
    Alert.alert("تأكيد", "حذف الدفعة؟", [
      { text: "إلغاء", style: "cancel" },
      {
        text: "حذف",
        style: "destructive",
        onPress: () => {
          softDeletePayment(payment_uuid);
          setRefresh((x) => x + 1);
        },
      },
    ]);
  }, []);

  if (!uuid || !inv) {
    return (
      <Screen>
        <View style={styles.topBar}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
            <AppText bold>رجوع</AppText>
          </Pressable>
          <AppText bold style={{ fontSize: 18 }}>تفاصيل الفاتورة</AppText>
          <View style={{ width: 60 }} />
        </View>

        <Card>
          <AppText bold>الفاتورة غير موجودة</AppText>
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
        <AppText bold style={{ fontSize: 18 }}>تفاصيل الفاتورة</AppText>
        <View style={{ width: 60 }} />
      </View>

      {/* Summary */}
      <Card>
        <View style={styles.rowBetween}>
          <AppText bold style={{ fontSize: 16, flex: 1 }} numberOfLines={1}>
            {inv.customer_name?.trim() ? inv.customer_name : "بدون زبون"}
          </AppText>
          <AppText style={{ color: theme.colors.muted }}>
            {inv.customer_type === "WHOLESALE" ? "جملة" : "تجزئة"}
          </AppText>
        </View>

        <View style={{ height: 8 }} />

        <View style={styles.rowBetween}>
          <AppText style={{ color: theme.colors.muted }}>
            {new Date(inv.created_at).toLocaleString()}
          </AppText>
          <AppText bold style={{ fontSize: 18 }}>{fmtMoney(inv.total)}</AppText>
        </View>

        <View style={{ height: 8 }} />

        <View style={styles.rowBetween}>
          <AppText style={{ color: theme.colors.muted }}>المدفوع: {fmtMoney(inv.paid_amount)}</AppText>
          <AppText style={{ color: theme.colors.muted }}>المتبقي: {fmtMoney(remaining)}</AppText>
        </View>

        {!!inv.notes && (
          <>
            <View style={{ height: 10 }} />
            <AppText style={{ color: theme.colors.muted }}>{inv.notes}</AppText>
          </>
        )}

        <View style={{ height: 12 }} />

        {/* ✅ Add payment button */}
        <AppButton
          title="إضافة دفعة"
          onPress={() => setPayModal(true)}
        />
      </Card>

      <View style={{ height: 10 }} />

      {/* Lines */}
      <Card style={{ flex: 1 }}>
        <AppText bold style={{ fontSize: 16 }}>البنود</AppText>
        <View style={{ height: 10 }} />

        <FlatList
          data={lines}
          keyExtractor={(x) => x.uuid}
          contentContainerStyle={{ gap: 10, paddingBottom: 10 }}
          renderItem={({ item }) => (
            <View style={styles.lineRow}>
              <View style={styles.rowBetween}>
                <AppText bold style={{ flex: 1 }} numberOfLines={1}>
                  {item.item_name}
                </AppText>
                <AppText style={{ color: theme.colors.muted }}>
                  × {item.qty}
                </AppText>
              </View>

              <View style={styles.rowBetween}>
                <AppText style={{ color: theme.colors.muted }}>
                  سعر: {fmtMoney(item.unit_price ?? item.price)}
                </AppText>
                <AppText bold>{fmtMoney(item.line_total ?? item.subtotal)}</AppText>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={{ paddingVertical: 18, alignItems: "center" }}>
              <AppText style={{ color: theme.colors.muted }}>لا يوجد بنود</AppText>
            </View>
          }
        />
      </Card>

      <View style={{ height: 10 }} />

      {/* Payments list */}
      <Card>
        <View style={styles.rowBetween}>
          <AppText bold style={{ fontSize: 16 }}>دفعات الفاتورة</AppText>
          <AppText style={{ color: theme.colors.muted }}>عدد: {payments.length}</AppText>
        </View>

        <View style={{ height: 10 }} />

        <FlatList
          data={payments}
          keyExtractor={(x) => x.uuid}
          contentContainerStyle={{ gap: 10, paddingBottom: 10 }}
          nestedScrollEnabled
          renderItem={({ item }) => (
            <View style={styles.payRow}>
              <View style={styles.rowBetween}>
                <AppText bold style={{ flex: 1 }} numberOfLines={1}>
                  {new Date(item.created_at).toLocaleString()}
                </AppText>

                <Pressable onPress={() => deletePayment(item.uuid)} style={styles.delBtn}>
                  <AppText bold style={{ color: theme.colors.danger }}>حذف</AppText>
                </Pressable>
              </View>

              <View style={styles.rowBetween}>
                <AppText style={{ color: theme.colors.muted }}>{item.notes || ""}</AppText>
                <AppText bold style={{ fontSize: 16 }}>{fmtMoney(item.amount)}</AppText>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={{ paddingVertical: 14, alignItems: "center" }}>
              <AppText style={{ color: theme.colors.muted }}>لا توجد دفعات</AppText>
            </View>
          }
        />
      </Card>

      {/* Actions */}
      <View style={styles.bottomBar}>
        <View style={{ flexDirection: "row-reverse", gap: 10 }}>
          <AppButton
            title="تعديل"
            variant="outline"
            onPress={() => navigation.navigate("InvoiceCreate", { invoice_uuid: uuid })}
            style={{ flex: 1, height: 48 }}
          />
          <AppButton
            title="حذف"
            variant="danger"
            onPress={onDeleteInvoice}
            style={{ flex: 1, height: 48 }}
          />
        </View>
      </View>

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
            <AppText style={{ color: theme.colors.muted, marginBottom: 10 }}>
              المتبقي: {fmtMoney(remaining)}
            </AppText>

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
              placeholder="مثال: دفعة على الفاتورة"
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
  rowBetween: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  lineRow: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.bg,
    borderRadius: theme.radius.md,
    padding: 12,
    gap: 6,
  },
  payRow: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.bg,
    borderRadius: theme.radius.md,
    padding: 12,
    gap: 6,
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
  bottomBar: {
    marginTop: 10,
    marginBottom: 16,
  },
  modalTop: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
});
