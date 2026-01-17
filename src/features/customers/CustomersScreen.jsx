import React, { useMemo, useState, useCallback } from "react";
import { View, FlatList, Pressable, StyleSheet, Alert } from "react-native";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import AppInput from "../../components/AppInput";
import AppButton from "../../components/AppButton";
import ProLock from "../../components/ProLock";

import { listCustomers, deleteCustomer } from "./customers.repo";
import { theme } from "../../theme/theme";
import { getPlan, entitlements } from "../../utils/entitlements";

export default function CustomersScreen({ navigation }) {
  const [q, setQ] = useState("");
  const [refresh, setRefresh] = useState(0);

  const plan = useMemo(getPlan, []);
  const caps = useMemo(() => entitlements(plan), [plan]);

  const data = useMemo(() => listCustomers(q), [q, refresh]);

  const openAdd = useCallback(() => {
    navigation.navigate("DistributorCustomerForm", { mode: "create" });
  }, [navigation]);

  const openEdit = useCallback(
    (uuid) => navigation.navigate("DistributorCustomerForm", { mode: "edit", uuid }),
    [navigation]
  );

  const openAccount = useCallback(
    (uuid) => navigation.navigate("DistributorCustomerAccount", { uuid }),
    [navigation]
  );

  return (
    <Screen>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <AppText bold style={styles.title}>الزبائن</AppText>
          <AppText style={styles.subtitle}>إدارة الزبائن بسرعة وبشكل مرتب</AppText>
        </View>

        <Pressable onPress={openAdd} style={styles.addPill}>
          <AppText bold style={styles.addPillText}>+ إضافة</AppText>
        </Pressable>
        <Pressable
  onPress={() => navigation.getParent()?.navigate("DevActivate")}
  style={styles.devPill}
>
  <AppText bold style={{ color: "#fff" }}>تجربة Pro</AppText>
</Pressable>
      </View>

      <Card style={styles.searchCard}>
        <AppInput label="بحث" value={q} onChangeText={setQ} placeholder="اكتب اسم الزبون..." />
      </Card>

      <FlatList
        data={data}
        keyExtractor={(item) => item.uuid}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <Pressable onPress={() => openEdit(item.uuid)} style={styles.rowPress}>
            <Card style={styles.rowCard}>
              <View style={styles.rowTop}>
                <AppText bold style={styles.rowName}>{item.name}</AppText>
                <AppText style={styles.rowMeta}>{item.phone || ""}</AppText>
              </View>

              {!!item.address && (
                <AppText style={styles.rowAddress} numberOfLines={1}>
                  {item.address}
                </AppText>
              )}

              <View style={styles.rowActions}>
                {caps.canDebt ? (
                  <AppButton
                    title="حساب"
                    variant="outline"
                    onPress={() => openAccount(item.uuid)}
                    style={styles.actionBtn}
                  />
                ) : (
                  // ✅ BASIC: قفل بدل فتح الحساب
                  <Pressable
                    onPress={() =>
                      Alert.alert("Pro", "ميزة الحسابات متاحة في خطة Pro فقط.")
                    }
                    style={styles.lockPill}
                  >
                    <AppText bold style={{ color: theme.colors.text }}>🔒 حساب</AppText>
                  </Pressable>
                )}

                <AppButton
                  title="حذف"
                  variant="outline"
                  onPress={() => {
                    Alert.alert("تأكيد", "حذف الزبون؟", [
                      { text: "إلغاء", style: "cancel" },
                      {
                        text: "حذف",
                        style: "destructive",
                        onPress: () => {
                          deleteCustomer(item.uuid);
                          setRefresh((x) => x + 1);
                        },
                      },
                    ]);
                  }}
                  style={styles.actionBtn}
                />
              </View>

              {!caps.canDebt && (
                <View style={{ marginTop: 10 }}>
                  <ProLock
                    title="الحسابات والديون (Pro)"
                    subtitle="فعّل Pro لتشوف الرصيد والدفعات لكل زبون."
                  />
                </View>
              )}
            </Card>
          </Pressable>
        )}
        ListFooterComponent={<View style={{ height: 14 }} />}
      />

      <View style={styles.bottomBar}>
        <AppButton title="إضافة زبون جديد" onPress={openAdd} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 12 ,direction:"rtl" },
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

  searchCard: { marginBottom: 10 },
  listContent: { paddingBottom: 90 },

  rowPress: { marginBottom: 10 },
  rowCard: { paddingVertical: 12 },

  rowTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
    direction:"rtl"
  },
  rowName: { fontSize: 16, flex: 1 },
  rowMeta: { color: theme.colors.muted },
  rowAddress: { color: theme.colors.muted, marginTop: 6 },

  rowActions: {
    marginTop: 10,
    flexDirection: "row-reverse",
    gap: 10,
    justifyContent: "flex-start",
    alignItems: "center",
  },

  actionBtn: { height: 44, width: 120 },

  lockPill: {
    width: 120,
    height: 44,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },

  bottomBar: { position: "absolute", left: 16, right: 16, bottom: 16 },
  devPill: {
  backgroundColor: theme.colors.primary,
  paddingHorizontal: 14,
  height: 40,
  borderRadius: 999,
  alignItems: "center",
  justifyContent: "center",
},
});
