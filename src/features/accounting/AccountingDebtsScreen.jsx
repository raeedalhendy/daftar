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

import { listParties, createParty, getPartyBalance, countOverdueDebts } from "./accountingDebts.repo";

function fmt(n) {
  const x = Number(n ?? 0);
  return Number.isFinite(x) ? x.toLocaleString() : "0";
}

function Pill({ active, title, onPress }) {
  return (
    <Pressable onPress={onPress} style={[styles.pill, active && styles.pillActive]}>
      <AppText bold style={[styles.pillText, active && styles.pillTextActive]}>{title}</AppText>
    </Pressable>
  );
}

export default function AccountingDebtsScreen({ navigation }) {
  const plan = useMemo(getPlan, []);
  const isPro = String(plan || "").toUpperCase() === "PRO";

  const [refresh, setRefresh] = useState(0);
  const [q, setQ] = useState("");

  // Pro filter
  const [flt, setFlt] = useState("ALL"); // ALL | OVERDUE | DUE_SOON

  // add modal
  const [addModal, setAddModal] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");

  const partiesRaw = useMemo(() => listParties({ q: isPro ? q : "" }), [refresh, isPro, q]);

  const parties = useMemo(() => {
    // نحسب الرصيد لكل جهة (محلياً)
    const mapped = partiesRaw.map((p) => {
      const bal = getPartyBalance(p.uuid);
      const overdueCount = isPro ? countOverdueDebts(p.uuid) : 0;
      return { ...p, ...bal, overdueCount };
    });

    if (!isPro) return mapped;

    if (flt === "OVERDUE") return mapped.filter((x) => x.overdueCount > 0 && x.balance > 0);

    if (flt === "DUE_SOON") {
      // أبسط نسخة: نعتبر “قريب” = لديه due_date خلال 7 أيام (بدون query معقّد)
      // رح نعملها لاحقاً إذا بدك. حالياً نخليها نفس OVERDUE كplaceholder.
      return mapped.filter((x) => x.balance > 0);
    }

    return mapped;
  }, [partiesRaw, isPro, flt]);

  const openParty = useCallback(
    (uuid) => navigation.navigate("AccountingPartyDetails", { party_uuid: uuid }),
    [navigation]
  );

  const submitParty = useCallback(() => {
    const nm = String(name || "").trim();
    if (!nm) {
      Alert.alert("تنبيه", "أدخل اسم الجهة");
      return;
    }

    createParty({
      name: nm,
      phone: String(phone || "").trim() || null,
      notes: String(notes || "").trim() || null,
    });

    setName("");
    setPhone("");
    setNotes("");
    setAddModal(false);
    setRefresh((x) => x + 1);
    Alert.alert("تم", "تمت إضافة الجهة");
  }, [name, phone, notes]);

  return (
    <Screen>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <AppText bold>رجوع</AppText>
        </Pressable>
        <AppText bold style={{ fontSize: 18 }}>الذمم</AppText>
        <Pressable onPress={() => setAddModal(true)} style={styles.addBtn}>
          <Ionicons name="add" size={20} color="#fff" />
        </Pressable>
      </View>

      <Card>
        <View style={styles.rowBetween}>
          <AppText bold style={{ fontSize: 16 }}>الجهات</AppText>
          <Pressable onPress={() => setRefresh((x) => x + 1)} style={styles.refreshBtn}>
            <Ionicons name="refresh" size={18} color="#fff" />
          </Pressable>
        </View>

        <View style={{ height: 10 }} />

        {isPro ? (
          <>
            <AppInput label="بحث (Pro)" value={q} onChangeText={setQ} placeholder="ابحث بالاسم أو الهاتف..." />
            <View style={{ height: 10 }} />

            <View style={styles.pillsRow}>
              <Pill active={flt === "ALL"} title="الكل" onPress={() => setFlt("ALL")} />
              <Pill active={flt === "OVERDUE"} title="متأخر" onPress={() => setFlt("OVERDUE")} />
              <Pill active={flt === "DUE_SOON"} title="قريب" onPress={() => setFlt("DUE_SOON")} />
            </View>
          </>
        ) : (
          <ProLock title="بحث وفلاتر (Pro)" subtitle="فعّل Pro لتبحث وتفلتر المتأخر وقريب الاستحقاق." />
        )}
      </Card>

      <View style={{ height: 10 }} />

      <Card style={{ flex: 1 }}>
        <FlatList
          data={parties}
          keyExtractor={(x) => x.uuid}
          contentContainerStyle={{ gap: 10, paddingBottom: 10 }}
          renderItem={({ item }) => (
            <Pressable onPress={() => openParty(item.uuid)} style={styles.partyRow}>
              <View style={styles.rowBetween}>
                <AppText bold style={{ flex: 1 }} numberOfLines={1}>
                  {item.name}
                </AppText>

                {isPro && item.overdueCount > 0 && item.balance > 0 ? (
                  <View style={styles.badgeDanger}>
                    <AppText bold style={{ color: "#fff" }}>متأخر</AppText>
                  </View>
                ) : null}
              </View>

              <View style={[styles.rowBetween, { marginTop: 8 }]}>
                <AppText style={{ color: theme.colors.muted }} numberOfLines={1}>
                  هاتف: {item.phone || "-"}
                </AppText>

                <AppText bold style={{ fontSize: 16, color: item.balance > 0 ? theme.colors.danger : theme.colors.success }}>
                  {fmt(item.balance)}
                </AppText>
              </View>
            </Pressable>
          )}
          ListEmptyComponent={
            <View style={{ paddingVertical: 18, alignItems: "center" }}>
              <AppText style={{ color: theme.colors.muted }}>لا يوجد جهات</AppText>
            </View>
          }
        />
      </Card>

      {/* Add Party Modal */}
      <Modal visible={addModal} animationType="slide" onRequestClose={() => setAddModal(false)}>
        <Screen>
          <View style={styles.topBar}>
            <Pressable onPress={() => setAddModal(false)} style={styles.backBtn}>
              <AppText bold>رجوع</AppText>
            </Pressable>
            <AppText bold style={{ fontSize: 18 }}>إضافة جهة</AppText>
            <View style={{ width: 44 }} />
          </View>

          <Card>
            <AppInput label="الاسم" value={name} onChangeText={setName} placeholder="اسم الجهة..." />
            <View style={{ height: 10 }} />
            <AppInput label="هاتف (اختياري)" value={phone} onChangeText={setPhone} placeholder="09..." />
            <View style={{ height: 10 }} />
            <AppInput label="ملاحظات (اختياري)" value={notes} onChangeText={setNotes} placeholder="..." />
            <View style={{ height: 12 }} />
            <AppButton title="حفظ" onPress={submitParty} />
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
  addBtn: {
    width: 44,
    height: 40,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.primary,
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

  partyRow: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.bg,
    borderRadius: theme.radius.md,
    padding: 12,
  },

  badgeDanger: {
    backgroundColor: theme.colors.danger,
    paddingHorizontal: 10,
    height: 28,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },

  pillsRow: { flexDirection: "row-reverse", gap: 10 },
  pill: {
    flex: 1,
    height: 42,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  pillActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  pillText: { color: theme.colors.text },
  pillTextActive: { color: "#fff" },
});
