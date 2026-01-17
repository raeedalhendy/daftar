import React, { useMemo, useState } from "react";
import { View, StyleSheet, Pressable, FlatList, Modal, Alert } from "react-native";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import AppInput from "../../components/AppInput";
import AppButton from "../../components/AppButton";
import { theme } from "../../theme/theme";

import {
  getLedgerCustomer,
  listLedgerEntries,
  createLedgerEntry,
  softDeleteLedgerEntry,
  getLedgerBalance,
} from "./ledger.repo";

function fmt(n) {
  const x = Number(n ?? 0);
  return Number.isFinite(x) ? x.toLocaleString() : "0";
}

export default function LedgerCustomerAccountScreen({ navigation, route }) {
  const uuid = route?.params?.uuid;
  const [refresh, setRefresh] = useState(0);

  const customer = useMemo(() => (uuid ? getLedgerCustomer(uuid) : null), [uuid, refresh]);
  const entries = useMemo(() => (uuid ? listLedgerEntries(uuid) : []), [uuid, refresh]);
  const bal = useMemo(() => (uuid ? getLedgerBalance(uuid) : { debts: 0, payments: 0, balance: 0 }), [uuid, refresh]);

  // modal
  const [modal, setModal] = useState(false);
  const [type, setType] = useState("DEBT"); // DEBT | PAYMENT
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");

  if (!uuid || !customer) {
    return (
      <Screen>
        <Card>
          <AppText bold>الزبون غير موجود</AppText>
        </Card>
      </Screen>
    );
  }

  const openAdd = (t) => {
    setType(t);
    setAmount("");
    setNotes("");
    setModal(true);
  };

  const submit = () => {
    const n = Number(String(amount).replace(",", "."));
    if (!Number.isFinite(n) || n <= 0) {
      Alert.alert("تنبيه", "أدخل مبلغ صحيح");
      return;
    }

    createLedgerEntry({
      customer_uuid: uuid,
      type,
      amount: n,
      notes: notes.trim() || null,
    });

    setModal(false);
    setRefresh((x) => x + 1);
  };

  return (
    <Screen>
      {/* Top */}
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <AppText bold>رجوع</AppText>
        </Pressable>
        <AppText bold style={{ fontSize: 18 }} numberOfLines={1}>
          {customer.name}
        </AppText>
        <View style={{ width: 60 }} />
      </View>

      {/* Summary */}
      <Card>
        <View style={styles.rowBetween}>
          <AppText style={styles.muted}>ديون</AppText>
          <AppText bold style={{ fontSize: 16 }}>{fmt(bal.debts)}</AppText>
        </View>

        <View style={{ height: 8 }} />

        <View style={styles.rowBetween}>
          <AppText style={styles.muted}>دفعات</AppText>
          <AppText bold style={{ fontSize: 16 }}>{fmt(bal.payments)}</AppText>
        </View>

        <View style={{ height: 12 }} />

        <View style={styles.balanceBox}>
          <AppText style={styles.muted}>الرصيد</AppText>
          <AppText
            bold
            style={{
              fontSize: 22,
              color: bal.balance > 0 ? theme.colors.danger : theme.colors.success,
            }}
          >
            {fmt(bal.balance)}
          </AppText>
        </View>

        <View style={{ height: 12 }} />

        <View style={{ flexDirection: "row-reverse", gap: 10 }}>
          <AppButton title="+ دين" onPress={() => openAdd("DEBT")} style={{ flex: 1, height: 48 }} />
          <AppButton title="- دفعة" variant="outline" onPress={() => openAdd("PAYMENT")} style={{ flex: 1, height: 48 }} />
        </View>
      </Card>

      <View style={{ height: 10 }} />

      {/* Entries */}
      <Card style={{ flex: 1 }}>
        <AppText bold style={{ fontSize: 16 }}>السجل</AppText>
        <View style={{ height: 10 }} />

        <FlatList
          data={entries}
          keyExtractor={(x) => x.uuid}
          contentContainerStyle={{ gap: 10, paddingBottom: 10 }}
          renderItem={({ item }) => {
            const isDebt = item.type === "DEBT";
            return (
              <View style={styles.entryRow}>
                <View style={styles.rowBetween}>
                  <AppText bold style={{ flex: 1 }} numberOfLines={1}>
                    {isDebt ? "دين" : "دفعة"} • {new Date(item.created_at).toLocaleString()}
                  </AppText>

                  <Pressable
                    onPress={() =>
                      Alert.alert("تأكيد", "حذف العملية؟", [
                        { text: "إلغاء", style: "cancel" },
                        {
                          text: "حذف",
                          style: "destructive",
                          onPress: () => {
                            softDeleteLedgerEntry(item.uuid);
                            setRefresh((x) => x + 1);
                          },
                        },
                      ])
                    }
                    style={styles.delBtn}
                  >
                    <AppText bold style={{ color: theme.colors.danger }}>حذف</AppText>
                  </Pressable>
                </View>

                <View style={styles.rowBetween}>
                  <AppText style={styles.muted} numberOfLines={1}>
                    {item.notes || ""}
                  </AppText>
                  <AppText
                    bold
                    style={{
                      fontSize: 16,
                      color: isDebt ? theme.colors.danger : theme.colors.success,
                    }}
                  >
                    {isDebt ? "+" : "-"} {fmt(item.amount)}
                  </AppText>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={{ paddingVertical: 18, alignItems: "center" }}>
              <AppText style={styles.muted}>لا يوجد عمليات بعد</AppText>
            </View>
          }
        />
      </Card>

      {/* Modal */}
      <Modal visible={modal} animationType="slide" onRequestClose={() => setModal(false)}>
        <Screen>
          <View style={styles.topBar}>
            <Pressable onPress={() => setModal(false)} style={styles.backBtn}>
              <AppText bold>رجوع</AppText>
            </Pressable>
            <AppText bold style={{ fontSize: 18 }}>{type === "DEBT" ? "إضافة دين" : "إضافة دفعة"}</AppText>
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
              placeholder={type === "DEBT" ? "مثال: مشتريات" : "مثال: تسديد"}
            />
            <View style={{ height: 12 }} />
            <AppButton title="حفظ" onPress={submit} />
          </Card>
        </Screen>
      </Modal>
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

  muted: { color: theme.colors.muted },

  rowBetween: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", gap: 10 },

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

  entryRow: {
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
});
