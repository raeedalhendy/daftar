import React, { useMemo, useState, useCallback } from "react";
import { View, FlatList, Pressable, StyleSheet } from "react-native";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import AppInput from "../../components/AppInput";

import { listItems } from "../items/items.repo";
import { theme } from "../../theme/theme";

function fmt(n) {
  const x = Number(n ?? 0);
  return Number.isFinite(x) ? x.toLocaleString() : "0";
}

const LOW_STOCK_THRESHOLD = 5;

export default function StockScreen({ navigation }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("ALL"); // ALL | LOW | OUT

  const data = useMemo(() => {
    const items = listItems(q);

    if (filter === "OUT") return items.filter((x) => Number(x.qty ?? 0) <= 0);
    if (filter === "LOW")
      return items.filter((x) => {
        const qty = Number(x.qty ?? 0);
        return qty > 0 && qty <= LOW_STOCK_THRESHOLD;
      });

    return items;
  }, [q, filter]);

  const summary = useMemo(() => {
    const all = listItems("");
    const out = all.filter((x) => Number(x.qty ?? 0) <= 0).length;
    const low = all.filter((x) => {
      const qty = Number(x.qty ?? 0);
      return qty > 0 && qty <= LOW_STOCK_THRESHOLD;
    }).length;

    return { out, low, total: all.length };
  }, []);

  const openEdit = useCallback(
    (uuid) => navigation.navigate("DistributorItemForm", { mode: "edit", uuid }),
    [navigation]
  );

  const badgeForQty = (qty) => {
    const qn = Number(qty ?? 0);

    if (qn <= 0) {
      return { label: "نفد", bg: "#111827", fg: "#fff" };
    }
    if (qn <= LOW_STOCK_THRESHOLD) {
      return { label: "قارب ينفد", bg: theme.colors.danger, fg: "#fff" };
    }
    return { label: "متوفر", bg: theme.colors.card, fg: theme.colors.text };
  };

  return (
    <Screen>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <AppText bold style={styles.title}>المخزون</AppText>
          <AppText style={styles.subtitle}>
            منخفض: {summary.low} | نفد: {summary.out} | إجمالي: {summary.total}
          </AppText>
        </View>
      </View>

      {/* Search */}
      <Card style={{ marginBottom: 10 }}>
        <AppInput
          label="بحث"
          value={q}
          onChangeText={setQ}
          placeholder="اكتب اسم المنتج..."
        />
      </Card>

      {/* Filters */}
      <View style={styles.filtersRow}>
        <Pressable
          onPress={() => setFilter("ALL")}
          style={[styles.filterPill, filter === "ALL" && styles.filterPillActive]}
        >
          <AppText bold style={[styles.filterText, filter === "ALL" && styles.filterTextActive]}>
            الكل
          </AppText>
        </Pressable>

        <Pressable
          onPress={() => setFilter("LOW")}
          style={[styles.filterPill, filter === "LOW" && styles.filterPillActive]}
        >
          <AppText bold style={[styles.filterText, filter === "LOW" && styles.filterTextActive]}>
            منخفض (≤ {LOW_STOCK_THRESHOLD})
          </AppText>
        </Pressable>

        <Pressable
          onPress={() => setFilter("OUT")}
          style={[styles.filterPill, filter === "OUT" && styles.filterPillActive]}
        >
          <AppText bold style={[styles.filterText, filter === "OUT" && styles.filterTextActive]}>
            نفد (0)
          </AppText>
        </Pressable>
      </View>

      {/* List */}
      <FlatList
        data={data}
        keyExtractor={(x) => x.uuid}
        contentContainerStyle={{ paddingBottom: 20 }}
        renderItem={({ item }) => {
          const b = badgeForQty(item.qty);
          return (
            <Pressable onPress={() => openEdit(item.uuid)} style={{ marginBottom: 10 }}>
              <Card style={{ paddingVertical: 12 }}>
                <View style={styles.rowTop}>
                  <AppText bold style={{ flex: 1 }} numberOfLines={1}>
                    {item.name}
                  </AppText>

                  <View style={[styles.badge, { backgroundColor: b.bg }]}>
                    <AppText bold style={{ color: b.fg }}>{b.label}</AppText>
                  </View>
                </View>

                <View style={styles.rowBottom}>
                  <AppText style={{ color: theme.colors.muted }}>
                    مخزون: {fmt(item.qty ?? 0)}
                  </AppText>

                  {/* اختياري: عرض الأسعار */}
                  <AppText style={{ color: theme.colors.muted }}>
                    تجزئة: {fmt(item.price_retail ?? item.price ?? 0)} | جملة:{" "}
                    {fmt(item.price_wholesale ?? item.price ?? 0)}
                  </AppText>
                </View>
              </Card>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <View style={{ paddingTop: 30, alignItems: "center" }}>
            <AppText style={{ color: theme.colors.muted }}>لا يوجد نتائج</AppText>
          </View>
        }
      />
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

  filtersRow: {
    flexDirection: "row-reverse",
    gap: 10,
    marginBottom: 10,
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
    paddingHorizontal: 10,
  },
  filterPillActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  filterText: { color: theme.colors.text, fontSize: 12 },
  filterTextActive: { color: "#fff" },

  rowTop: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  rowBottom: {
    marginTop: 8,
    gap: 6,
  },
  badge: {
    paddingHorizontal: 12,
    height: 32,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
});
