import React, { useMemo, useState, useCallback } from "react";
import { View, StyleSheet, Pressable, FlatList, Modal, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import AppInput from "../../components/AppInput";
import AppButton from "../../components/AppButton";
import ProLock from "../../components/ProLock";
import { theme } from "../../theme/theme";
import { getPlan } from "../../utils/entitlements";

import {
  getParty,
  getPartyBalance,
  listPartyTxns,
  createPartyTxn,
  softDeletePartyTxn,
} from "./accountingDebts.repo";

function fmt(n) {
  const x = Number(n ?? 0);
  return Number.isFinite(x) ? x.toLocaleString() : "0";
}

export default function AccountingPartyDetailsScreen({ navigation, route }) {
  const party_uuid = route?.params?.party_uuid;

  const plan = useMemo(getPlan, []);
  const isPro = String(plan || "").toUpperCase() === "PRO";

  const [refresh, setRefresh] = useState(0);

  const party = useMemo(() => (party_uuid ? getParty(party_uuid) : null), [party_uuid, refresh]);
  const bal = useMemo(() => (party_uuid ? getPartyBalance(party_uuid) : { debts: 0, payments: 0, balance: 0 }), [party_uuid, refresh]);
  const txns = useMemo(() => (party_uuid ? listPartyTxns(party_uuid) : []), [party_uuid, refresh]);

  // modals
  const [modal, setModal] = useState(false);
  const [type, setType] = useState("DEBT"); // DEBT | PAYMENT
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");

  // Pro due_date
  const [dueDate, setDueDate] = useState(""); // YYYY-MM-DD

  const openAdd = useCallback((tp) => {
    setType(tp);
    setAmount("");
    setNotes("");
    setDueDate("");
    setModal(true);
  }, []);

  const submit = useCallback(() => {
    const n = Number(String(amount || "").replace(",", "."));
    if (!Number.isFinite(n) || n <= 0) {
      Alert.alert("تنبيه", "أدخل مبلغ صحيح");
      return;
    }

    let dueISO = null;
    if (type === "DEBT" && isPro) {
      const d = String(dueDate || "").trim();
      if (d) {
        const dd = new Date(`${d}T23:59:59.999Z`);
        if (Number.isFinite(dd.getTime())) dueISO = dd.toISOString();
      }
    }

    createPartyTxn({
      party_uuid,
      type,
      amount: n,
      due_date: dueISO,
      notes: String(notes || "").trim() || null,
    });

    setModal(false);
    setRefresh((x) => x + 1);
  }, [amount, notes, type, isPro, dueDate, party_uuid]);

  const confirmDeleteTxn = useCallback((uuid) => {
    Alert.alert("تأكيد", "حذف الحركة؟", [
      { text: "إلغاء", style: "cancel" },
      {
        text: "حذف",
        style: "destructive",
        onPress: () => {
          softDeletePartyTxn(uuid);
          setRefresh((x) => x + 1);
        },
      },
    ]);
  }, []);

  if (!party_uuid || !party) {
    return (
      <Screen>
        <View style={styles.topBar}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
            <AppText bold>رجوع</AppText>
          </Pressable>
          <AppText bold style={{ fontSize: 18 }}>تفاصيل الذمة</AppText>
          <View style={{ width: 60 }} />
        </View>
        <Card>
          <AppText bold>غير موجود</AppText>
        </Card>
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <AppText bold>رجوع</AppText>
        </Pressable>
        <AppText bold style={{ fontSize: 18 }} numberOfLines={1}>
          {party.name}
        </AppText>
        <View style={{ width: 60 }} />
      </View>

      {/* Summary */}
      <Card>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1 }}>
            <AppText style={{ color: theme.colors.muted }}>الرصيد</AppText>
            <AppText
              bold
              style={{ fontSize: 22, color: bal.balance > 0 ? theme.colors.danger : theme.colors.success }}
            >
              {fmt(bal.balance)}
            </AppText>
          </View>

          <View style={{ alignItems: "flex-start" }}>
            <AppText style={{ color: theme.colors.muted }}>ديون: {fmt(bal.debts)}</AppText>
            <AppText style={{ color: theme.colors.muted, marginTop: 4 }}>دفعات: {fmt(bal.payments)}</AppText>
          </View>
        </View>

        <View style={{ height: 12 }} />

        <View style={{ flexDirection: "row-reverse", gap: 10 }}>
          <AppButton title="+ دين" onPress={() => openAdd("DEBT")} style={{ flex: 1, height: 48 }} />
          <AppButton title="+ دفعة" variant="outline" onPress={() => openAdd("PAYMENT")} style={{ flex: 1, height: 48 }} />
        </View>
      </Card>

      <View style={{ height: 10 }} />

      {/* Txns */}
      <Card style={{ flex: 1 }}>
        <View style={styles.rowBetween}>
          <AppText bold style={{ fontSize: 16 }}>الحركات</AppText>
          <Pressable onPress={() => setRefresh((x) => x + 1)} style={styles.refreshBtn}>
            <Ionicons name="refresh" size={18} color="#fff" />
          </Pressable>
        </View>

        <View style={{ height: 10 }} />

        <FlatList
          data={txns}
          keyExtractor={(x) => x.uuid}
          contentContainerStyle={{ gap: 10, paddingBottom: 10 }}
          renderItem={({ item }) => {
            const isDebt = item.type === "DEBT";
            return (
              <View style={styles.txnRow}>
                <View style={styles.rowBetween}>
                  <AppText bold style={{ flex: 1 }} numberOfLines={1}>
                    {isDebt ? "دين" : "دفعة"}
                  </AppText>

                  <Pressable onPress={() => confirmDeleteTxn(item.uuid)} style={styles.delPill}>
                    <AppText bold style={{ color: theme.colors.danger }}>حذف</AppText>
                  </Pressable>
                </View>

                <View style={[styles.rowBetween, { marginTop: 6 }]}>
                  <AppText style={{ color: theme.colors.muted }}>
                    {new Date(item.created_at).toLocaleString()}
                  </AppText>

                  <AppText bold style={{ fontSize: 16, color: isDebt ? theme.colors.danger : theme.colors.success }}>
                    {isDebt ? `+ ${fmt(item.amount)}` : `- ${fmt(item.amount)}`}
                  </AppText>
                </View>

                {!!item.due_date && (
                  <AppText style={{ color: theme.colors.muted, marginTop: 6 }}>
                    استحقاق: {new Date(item.due_date).toLocaleDateString()}
                  </AppText>
                )}

                {!!item.notes && (
                  <AppText style={{ color: theme.colors.muted, marginTop: 6 }} numberOfLines={2}>
                    {item.notes}
                  </AppText>
                )}
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={{ paddingVertical: 18, alignItems: "center" }}>
              <AppText style={{ color: theme.colors.muted }}>لا يوجد حركات</AppText>
            </View>
          }
        />
      </Card>

      {/* Add Modal */}
      <Modal visible={modal} animationType="slide" onRequestClose={() => setModal(false)}>
        <Screen>
          <View style={styles.topBar}>
            <Pressable onPress={() => setModal(false)} style={styles.backBtn}>
              <AppText bold>رجوع</AppText>
            </Pressable>
            <AppText bold style={{ fontSize: 18 }}>
              {type === "DEBT" ? "إضافة دين" : "إضافة دفعة"}
            </AppText>
            <View style={{ width: 60 }} />
          </View>

          <Card>
            <AppInput
              label="المبلغ"
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
              placeholder="0"
            />

            <View style={{ height: 10 }} />

            {type === "DEBT" ? (
              isPro ? (
                <AppInput
                  label="تاريخ الاستحقاق (Pro) - اختياري"
                  value={dueDate}
                  onChangeText={setDueDate}
                  placeholder="2026-01-31"
                />
              ) : (
                <ProLock title="الاستحقاق (Pro)" subtitle="فعّل Pro لتحديد تاريخ استحقاق للديون." />
              )
            ) : null}

            <View style={{ height: 10 }} />
            <AppInput
              label="ملاحظات (اختياري)"
              value={notes}
              onChangeText={setNotes}
              placeholder="..."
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

  rowBetween: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", gap: 10 },

  refreshBtn: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: "#111827",
    alignItems: "center",
    justifyContent: "center",
  },

  txnRow: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.bg,
    borderRadius: theme.radius.md,
    padding: 12,
  },

  delPill: {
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
