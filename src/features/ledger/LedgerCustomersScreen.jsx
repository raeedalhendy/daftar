import React, { useMemo, useState, useCallback } from "react";
import { View, StyleSheet, Pressable, FlatList } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import AppInput from "../../components/AppInput";
import AppButton from "../../components/AppButton";
import { theme } from "../../theme/theme";

import { db } from "../../db/database"; // أو إذا عندك db خاص لليدجر غيره

function fmt(n) {
  const x = Number(n ?? 0);
  return Number.isFinite(x) ? x.toLocaleString() : "0";
}

/**
 * ✅ يرجع الزبائن مع الرصيد:
 * balance = debts - payments
 */
function listLedgerCustomersWithBalance(search = "", onlyDebt = false) {
  const q = String(search || "").trim();
  const whereSearch = q ? `AND c.name LIKE ?` : "";
  const params = q ? [`%${q}%`] : [];

  const rows = db.getAllSync(
    `SELECT
       c.uuid,
       c.name,
       c.phone,
       c.notes,
       c.created_at,
       COALESCE(SUM(CASE WHEN e.type='DEBT' THEN e.amount ELSE 0 END), 0) AS debts,
       COALESCE(SUM(CASE WHEN e.type='PAYMENT' THEN e.amount ELSE 0 END), 0) AS payments,
       COALESCE(SUM(CASE WHEN e.type='DEBT' THEN e.amount ELSE 0 END), 0)
       - COALESCE(SUM(CASE WHEN e.type='PAYMENT' THEN e.amount ELSE 0 END), 0) AS balance
     FROM l_customers c
     LEFT JOIN l_entries e
       ON e.customer_uuid = c.uuid AND e.deleted_at IS NULL
     WHERE c.deleted_at IS NULL
       ${whereSearch}
     GROUP BY c.uuid
     ORDER BY balance DESC, c.name ASC`,
    params
  );

  if (!onlyDebt) return rows;
  return rows.filter((x) => Number(x.balance ?? 0) > 0);
}

export default function LedgerCustomersScreen({ navigation }) {
  const [q, setQ] = useState("");
  const [onlyDebt, setOnlyDebt] = useState(false);
  const [refresh, setRefresh] = useState(0);

  const data = useMemo(
    () => listLedgerCustomersWithBalance(q, onlyDebt),
    [q, onlyDebt, refresh]
  );

  const openAdd = useCallback(() => {
    navigation.navigate("LedgerCustomerForm", { mode: "create" });
  }, [navigation]);

  const openCustomer = useCallback(
    (uuid) => navigation.navigate("LedgerCustomerAccount", { uuid }),
    [navigation]
  );

  return (
    <Screen>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <AppText bold>رجوع</AppText>
        </Pressable>

        <View style={{ flex: 1, alignItems: "center" }}>
          <AppText bold style={{ fontSize: 18 }}>زبائن دفتر الديون</AppText>
        </View>

        <Pressable onPress={openAdd} style={styles.addPill}>
          <Ionicons name="add" size={20} color="#fff" />
        </Pressable>
      </View>

      {/* Search */}
      <Card style={{ marginBottom: 10 }}>
        <AppInput
          label="بحث"
          value={q}
          onChangeText={setQ}
          placeholder="اكتب اسم الزبون..."
        />

        <View style={{ height: 10 }} />

        <View style={styles.filtersRow}>
          <Pressable
            onPress={() => setOnlyDebt(false)}
            style={[
              styles.filterPill,
              !onlyDebt && styles.filterPillActive,
            ]}
          >
            <AppText
              bold
              style={[
                styles.filterText,
                !onlyDebt && styles.filterTextActive,
              ]}
            >
              الكل
            </AppText>
          </Pressable>

          <Pressable
            onPress={() => setOnlyDebt(true)}
            style={[
              styles.filterPill,
              onlyDebt && styles.filterPillActive,
            ]}
          >
            <AppText
              bold
              style={[
                styles.filterText,
                onlyDebt && styles.filterTextActive,
              ]}
            >
              عليه دين فقط
            </AppText>
          </Pressable>
        </View>
      </Card>

      {/* List */}
      <FlatList
        data={data}
        keyExtractor={(x) => x.uuid}
        contentContainerStyle={{ paddingBottom: 90, gap: 10 }}
        renderItem={({ item }) => {
          const balance = Number(item.balance ?? 0);
          const hasDebt = balance > 0;

          return (
            <Pressable onPress={() => openCustomer(item.uuid)}>
              <Card style={{ paddingVertical: 12 }}>
                <View style={styles.rowTop}>
                  <AppText bold style={{ flex: 1 }} numberOfLines={1}>
                    {item.name}
                  </AppText>

                  <View
                    style={[
                      styles.badge,
                      hasDebt ? styles.badgeDebt : styles.badgeOk,
                    ]}
                  >
                    <AppText bold style={{ color: "#fff" }}>
                      {hasDebt ? "دين" : "صفر"}
                    </AppText>
                  </View>
                </View>

                <View style={{ height: 6 }} />

                <View style={styles.rowBetween}>
                  <AppText style={{ color: theme.colors.muted }} numberOfLines={1}>
                    {item.phone || ""}
                  </AppText>

                  <AppText
                    bold
                    style={{
                      fontSize: 16,
                      color: hasDebt ? theme.colors.danger : theme.colors.success,
                    }}
                  >
                    {fmt(balance)}
                  </AppText>
                </View>

                <View style={{ height: 6 }} />

                <View style={styles.rowBetween}>
                  <AppText style={{ color: theme.colors.muted }}>
                    ديون: {fmt(item.debts)}
                  </AppText>
                  <AppText style={{ color: theme.colors.muted }}>
                    دفعات: {fmt(item.payments)}
                  </AppText>
                </View>
              </Card>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <View style={{ paddingTop: 30, alignItems: "center" }}>
            <AppText style={{ color: theme.colors.muted }}>
              لا يوجد زبائن
            </AppText>
          </View>
        }
      />

      {/* Bottom */}
      <View style={styles.bottomBar}>
        <AppButton title="إضافة زبون" onPress={openAdd} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
    gap: 10,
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
  addPill: {
    width: 44,
    height: 44,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.primary,
  },

  filtersRow: {
    flexDirection: "row-reverse",
    gap: 10,
  },
  filterPill: {
    flex: 1,
    height: 44,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  filterPillActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  filterText: { color: theme.colors.text },
  filterTextActive: { color: "#fff" },

  rowTop: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  rowBetween: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },

  badge: {
    paddingHorizontal: 12,
    height: 30,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeDebt: { backgroundColor: theme.colors.danger },
  badgeOk: { backgroundColor: theme.colors.success },

  bottomBar: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 16,
  },
});
