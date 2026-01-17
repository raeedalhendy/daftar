import React, { useMemo, useState, useCallback } from "react";
import { View, StyleSheet, Pressable, FlatList, Alert } from "react-native";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import AppInput from "../../components/AppInput";
import AppButton from "../../components/AppButton";
import { theme } from "../../theme/theme";

import { createJournal, listJournals, softDeleteJournal } from "./accounting.repo";

function fmt(n) {
  const x = Number(n ?? 0);
  return Number.isFinite(x) ? x.toLocaleString() : "0";
}

export default function AccountingJournalScreen({ navigation }) {
  const [refresh, setRefresh] = useState(0);

  // create form
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");

  const [debitAccount, setDebitAccount] = useState("صندوق");
  const [debitAmount, setDebitAmount] = useState("");

  const [creditAccount, setCreditAccount] = useState("مبيعات");
  const [creditAmount, setCreditAmount] = useState("");

  const data = useMemo(() => listJournals({ limit: 200 }), [refresh]);

  const submit = useCallback(() => {
    const d = Number(String(debitAmount).replace(",", "."));
    const c = Number(String(creditAmount).replace(",", "."));

    if (!Number.isFinite(d) || d <= 0) {
      Alert.alert("تنبيه", "أدخل مبلغ مدين صحيح");
      return;
    }
    if (!Number.isFinite(c) || c <= 0) {
      Alert.alert("تنبيه", "أدخل مبلغ دائن صحيح");
      return;
    }
    if (Math.abs(d - c) > 0.000001) {
      Alert.alert("تنبيه", "يجب أن يكون المدين = الدائن");
      return;
    }

    createJournal({
      title: title.trim() || null,
      notes: notes.trim() || null,
      lines: [
        { side: "DEBIT", account: debitAccount.trim() || "مدين", amount: d },
        { side: "CREDIT", account: creditAccount.trim() || "دائن", amount: c },
      ],
    });

    setTitle("");
    setNotes("");
    setDebitAmount("");
    setCreditAmount("");

    setRefresh((x) => x + 1);
    Alert.alert("تم", "تم حفظ القيد");
  }, [title, notes, debitAccount, debitAmount, creditAccount, creditAmount]);

  const confirmDelete = useCallback((uuid) => {
    Alert.alert("تأكيد", "حذف القيد؟", [
      { text: "إلغاء", style: "cancel" },
      {
        text: "حذف",
        style: "destructive",
        onPress: () => {
          softDeleteJournal(uuid);
          setRefresh((x) => x + 1);
        },
      },
    ]);
  }, []);

  return (
    <Screen>
      {/* Top bar */}
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <AppText bold>رجوع</AppText>
        </Pressable>
        <AppText bold style={{ fontSize: 18 }}>قيود يومية</AppText>
        <View style={{ width: 60 }} />
      </View>

      {/* Create */}
      <Card>
        <AppText bold style={{ fontSize: 16 }}>إضافة قيد</AppText>
        <View style={{ height: 10 }} />

        <AppInput label="العنوان (اختياري)" value={title} onChangeText={setTitle} placeholder="مثال: بيع نقدي" />
        <View style={{ height: 10 }} />
        <AppInput label="ملاحظات (اختياري)" value={notes} onChangeText={setNotes} placeholder="..." />

        <View style={{ height: 12 }} />

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <AppInput label="حساب مدين" value={debitAccount} onChangeText={setDebitAccount} placeholder="مثال: صندوق" />
          </View>
          <View style={{ width: 10 }} />
          <View style={{ flex: 1 }}>
            <AppInput
              label="مبلغ مدين"
              value={debitAmount}
              onChangeText={setDebitAmount}
              keyboardType="numeric"
              placeholder="0"
            />
          </View>
        </View>

        <View style={{ height: 10 }} />

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <AppInput label="حساب دائن" value={creditAccount} onChangeText={setCreditAccount} placeholder="مثال: مبيعات" />
          </View>
          <View style={{ width: 10 }} />
          <View style={{ flex: 1 }}>
            <AppInput
              label="مبلغ دائن"
              value={creditAmount}
              onChangeText={setCreditAmount}
              keyboardType="numeric"
              placeholder="0"
            />
          </View>
        </View>

        <View style={{ height: 12 }} />

        <AppButton title="حفظ القيد" onPress={submit} />
      </Card>

      <View style={{ height: 10 }} />

      {/* List */}
      <Card style={{ flex: 1 }}>
        <View style={styles.rowBetween}>
          <AppText bold style={{ fontSize: 16 }}>القيود</AppText>
          <AppText style={{ color: theme.colors.muted }}>عدد: {data.length}</AppText>
        </View>

        <View style={{ height: 10 }} />

        <FlatList
          data={data}
          keyExtractor={(x) => x.uuid}
          contentContainerStyle={{ gap: 10, paddingBottom: 10 }}
          renderItem={({ item }) => (
            <View style={styles.lineRow}>
              <View style={styles.rowBetween}>
                <AppText bold style={{ flex: 1 }} numberOfLines={1}>
                  {item.title?.trim() ? item.title : "قيد"}
                </AppText>

                <Pressable onPress={() => confirmDelete(item.uuid)} style={styles.delPill}>
                  <AppText bold style={{ color: theme.colors.danger }}>حذف</AppText>
                </Pressable>
              </View>

              <View style={[styles.rowBetween, { marginTop: 6 }]}>
                <AppText style={{ color: theme.colors.muted }}>
                  {new Date(item.created_at).toLocaleString()}
                </AppText>
                <AppText bold>{fmt(item.total_debit)}</AppText>
              </View>

              {!!item.notes && (
                <AppText style={{ color: theme.colors.muted, marginTop: 6 }} numberOfLines={2}>
                  {item.notes}
                </AppText>
              )}
            </View>
          )}
          ListEmptyComponent={
            <View style={{ paddingVertical: 18, alignItems: "center" }}>
              <AppText style={{ color: theme.colors.muted }}>لا يوجد قيود بعد</AppText>
            </View>
          }
        />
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
  row: { flexDirection: "row-reverse", alignItems: "center" },
  rowBetween: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", gap: 10 },

  lineRow: {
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
