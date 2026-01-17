import React, { useMemo, useState, useCallback, useEffect } from "react";
import { View, FlatList, Pressable, StyleSheet, Alert } from "react-native";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import AppInput from "../../components/AppInput";
import AppButton from "../../components/AppButton";
import ProLock from "../../components/ProLock";

import { listItems, deleteItem, getItemByBarcode } from "./items.repo";
import { theme } from "../../theme/theme";

import { getPlan, entitlements } from "../../utils/entitlements";

function fmt(n) {
  const x = Number(n);
  return Number.isFinite(x) ? x.toLocaleString() : "";
}

export default function ItemsScreen({ navigation, route }) {
  const [q, setQ] = useState("");
  const [refresh, setRefresh] = useState(0);

  // ✅ plan/caps
  const plan = useMemo(getPlan, []);
  const caps = useMemo(() => entitlements(plan), [plan]);

  const data = useMemo(() => listItems(q), [q, refresh]);

  const openAdd = useCallback(() => {
    navigation.navigate("DistributorItemForm", { mode: "create" });
  }, [navigation]);

  const openEdit = useCallback(
    (uuid) => navigation.navigate("DistributorItemForm", { mode: "edit", uuid }),
    [navigation]
  );

  // ✅ Receive scanned barcode from scanner screen
  useEffect(() => {
    const scanned = route?.params?.scanned_barcode;
    if (!scanned) return;

    const code = String(scanned).trim();
    navigation.setParams({ scanned_barcode: undefined });

    if (!code) return;

    const item = getItemByBarcode(code);

    if (item?.uuid) {
      // موجود: افتح تعديل
      navigation.navigate("ItemForm", { mode: "edit", uuid: item.uuid });
    } else {
      // غير موجود: افتح إضافة جديدة مع باركود جاهز
      navigation.navigate("ItemForm", { mode: "create", barcode: code });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route?.params?.scanned_barcode]);

  const scanBarcode = useCallback(() => {
    if (!caps.canBarcode) return;

    navigation.navigate("DistributorBarcodeScanner", {
      targetTab: "ItemsTab",
      targetScreen: "ItemsList",
    });
  }, [caps.canBarcode, navigation]);

  const renderPriceLine = (item) => {
    const r = item?.price_retail;
    const w = item?.price_wholesale;
    const old = item?.price; // fallback

    if (r == null && w == null && old == null) return "";

    if (r != null || w != null) {
      const parts = [];
      if (r != null) parts.push(`تجزئة: ${fmt(r)}`);
      if (w != null) parts.push(`جملة: ${fmt(w)}`);
      return parts.join("  |  ");
    }

    return fmt(old);
  };

  const confirmDelete = useCallback((uuid) => {
    Alert.alert("تأكيد", "حذف المنتج؟", [
      { text: "إلغاء", style: "cancel" },
      {
        text: "حذف",
        style: "destructive",
        onPress: () => {
          deleteItem(uuid);
          setRefresh((x) => x + 1);
        },
      },
    ]);
  }, []);

  return (
    <Screen>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <AppText bold style={styles.title}>المنتجات</AppText>
          <AppText style={styles.subtitle}>إدارة المنتجات بسرعة (Offline)</AppText>
        </View>

        {/* ✅ Barcode scan (Pro) */}
        <Pressable onPress={scanBarcode} style={styles.scanPill}>
          <AppText bold style={styles.scanPillText}>مسح</AppText>
        </Pressable>

        <Pressable onPress={openAdd} style={styles.addPill}>
          <AppText bold style={styles.addPillText}>+ إضافة</AppText>
        </Pressable>
      </View>

      {/* 🔒 Pro Lock hint (only show when user tries/needs?) 
          We'll show small card if feature not available */}
      {!caps.canBarcode && (
        <Card style={{ marginBottom: 10 }}>
          <ProLock
            title="الباركود بالكاميرا (Pro)"
            subtitle="فعّل Pro حتى تمسح باركود المنتج بالكاميرا وتضيفه/تعدله بسرعة."
          />
        </Card>
      )}

      {/* Search */}
      <Card style={styles.searchCard}>
        <AppInput
          label="بحث"
          value={q}
          onChangeText={setQ}
          placeholder="اكتب اسم المنتج..."
        />
      </Card>

      {/* List */}
      <FlatList
        data={data}
        keyExtractor={(item) => item.uuid}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <Pressable onPress={() => openEdit(item.uuid)} style={styles.rowPress}>
            <Card style={styles.rowCard}>
              <View style={styles.rowTop}>
                <AppText bold style={styles.rowName} numberOfLines={1}>
                  {item.name}
                </AppText>

                <AppText style={styles.rowMeta} numberOfLines={1}>
                  مخزون: {fmt(item.qty ?? 0)}
                </AppText>
              </View>

              <AppText style={styles.rowMeta} numberOfLines={1}>
                {renderPriceLine(item)}
              </AppText>

              {!!item.notes && (
                <AppText style={styles.rowNotes} numberOfLines={1}>
                  {item.notes}
                </AppText>
              )}

              <View style={styles.rowActions}>
                <AppButton
                  title="حذف"
                  variant="outline"
                  onPress={(e) => {
                    e?.stopPropagation?.();
                    confirmDelete(item.uuid);
                  }}
                  style={styles.deleteBtn}
                />
              </View>
            </Card>
          </Pressable>
        )}
        ListFooterComponent={<View style={{ height: 14 }} />}
        ListEmptyComponent={
          <View style={{ paddingTop: 30, alignItems: "center" }}>
            <AppText style={{ color: theme.colors.muted }}>
              لا يوجد منتجات بعد
            </AppText>
          </View>
        }
      />

      {/* Bottom primary action */}
      <View style={styles.bottomBar}>
        <AppButton title="إضافة منتج جديد" onPress={openAdd} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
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

  scanPill: {
    backgroundColor: theme.colors.card,
    paddingHorizontal: 14,
    height: 40,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  scanPillText: { color: theme.colors.text },

  searchCard: { marginBottom: 10 },
  listContent: { paddingBottom: 90 },

  rowPress: { marginBottom: 10 },
  rowCard: { paddingVertical: 12 },

  rowTop: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },
  rowName: { fontSize: 16, flex: 1 },
  rowMeta: { color: theme.colors.muted },

  rowNotes: { color: theme.colors.muted, marginTop: 6 },

  rowActions: {
    marginTop: 10,
    flexDirection: "row-reverse",
    gap: 10,
    justifyContent: "flex-start",
  },
  deleteBtn: { height: 44, width: 120 },

  bottomBar: { position: "absolute", left: 16, right: 16, bottom: 16 },
});
