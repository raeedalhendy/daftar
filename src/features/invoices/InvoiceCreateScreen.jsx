import React, { useEffect, useMemo, useState, useCallback } from "react";
import { View, StyleSheet, Pressable, FlatList, Alert, ScrollView } from "react-native";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import AppInput from "../../components/AppInput";
import AppButton from "../../components/AppButton";
import ProLock from "../../components/ProLock";

import { theme } from "../../theme/theme";
import { getPlan, entitlements } from "../../utils/entitlements";

import { listItems, getItemByBarcode } from "../items/items.repo";
import { listCustomers } from "../customers/customers.repo";
import {
  createInvoice,
  getInvoice,
  listInvoiceLines,
  updateInvoiceFull,
  updateInvoiceHeader,
  replaceInvoiceLines,
} from "./invoices.repo";

function fmt(n) { 
  const x = Number(n ?? 0);
  return Number.isFinite(x) ? x.toLocaleString() : "0";
}

export default function InvoiceCreateScreen({ navigation, route }) {
  const plan = useMemo(getPlan, []);
  const caps = useMemo(() => entitlements(plan), [plan]);

  const editingUuid = route?.params?.invoice_uuid ?? null;

  // ✅ customer
  const [customerQ, setCustomerQ] = useState("");
  const customers = useMemo(() => listCustomers(customerQ), [customerQ]);

  const [customerUuid, setCustomerUuid] = useState(null); // null = بدون زبون
  const selectedCustomer = useMemo(() => {
    if (!customerUuid) return null;
    return customers.find((c) => c.uuid === customerUuid) || null;
  }, [customerUuid, customers]);

  // ✅ customer type (controls pricing)
  const [customerType, setCustomerType] = useState("RETAIL");

  // ✅ mode: "pick" | "barcode"
  const [mode, setMode] = useState("pick");

  // ✅ lines: [{ item_uuid, name, price, qty, subtotal }]
  const [lines, setLines] = useState([]);

  // ✅ pick items
  const [q, setQ] = useState("");
  const items = useMemo(() => listItems(q), [q]);

  // ✅ load invoice for edit
  useEffect(() => {
    if (!editingUuid) return;

    const inv = getInvoice(editingUuid);
    if (!inv) return;

    setCustomerType(inv.customer_type || "RETAIL");
    setCustomerUuid(inv.customer_uuid || null);

    const existing = listInvoiceLines(editingUuid).map((x) => {
      const qty = Number(x.qty ?? 1);
      const price = Number(x.unit_price ?? 0);
      return {
        item_uuid: x.item_uuid,
        name: x.item_name,
        price,
        qty,
        subtotal: qty * price,
      };
    });

    setLines(existing);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingUuid]);

  // ✅ استقبال باركود من Scanner
  useEffect(() => {
    const scanned = route?.params?.scanned_barcode;
    if (scanned) {
      onBarcode(String(scanned));
      navigation.setParams({ scanned_barcode: undefined });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route?.params?.scanned_barcode]);

  const total = useMemo(
    () => lines.reduce((s, x) => s + Number(x.subtotal ?? 0), 0),
    [lines]
  );

  const getPriceForCustomerType = useCallback(
    (item) => {
      const retail = item?.price_retail ?? item?.price ?? 0;
      const wholesale = item?.price_wholesale ?? item?.price ?? 0;
      const p = customerType === "WHOLESALE" ? wholesale : retail;
      return Number(p ?? 0);
    },
    [customerType]
  );

  const addItemToInvoice = useCallback(
    
    (item) => {
      setLines((prev) => {
        const idx = prev.findIndex((x) => x.item_uuid === item.uuid);
        const price = getPriceForCustomerType(item);
const stock = Number(item.qty ?? 0);

        if (idx >= 0) {
          const copy = [...prev];
          const row = copy[idx];
          const qty = Number(row.qty ?? 1) + 1;
            const nextQty = Number(row.qty ?? 1) + 1;

          if (nextQty > stock) {
    Alert.alert("مخزون غير كافي", "لا يمكنك تجاوز كمية المخزون.");
    return prev;
  }

          copy[idx] = {
            ...row,
            qty,
            subtotal: qty * Number(row.price ?? 0),
          };
          return copy;
          
        }
        

        return [
          ...prev,
          {
            item_uuid: item.uuid,
            name: item.name,
            price,
            qty: 1,
            subtotal: 1 * price,
          },
        ];
      });
    },
    [getPriceForCustomerType]
  );

  const changeQty = useCallback((item_uuid, delta) => {
    setLines((prev) => {
      const idx = prev.findIndex((x) => x.item_uuid === item_uuid);
      if (idx < 0) return prev;

      const copy = [...prev];
      const row = copy[idx];
      const nextQty = Number(row.qty ?? 1) + delta;

      if (nextQty <= 0) {
        return copy.filter((x) => x.item_uuid !== item_uuid);
      }

      copy[idx] = {
        ...row,
        qty: nextQty,
        subtotal: nextQty * Number(row.price ?? 0),
      };
      return copy;
    });
  }, []);

  const onBarcode = (code) => {
    const b = String(code || "").trim();
    if (!b) return;

    const item = getItemByBarcode(b);
    if (!item) {
      Alert.alert("غير موجود", `لا يوجد منتج بهذا الباركود:\n${b}`);
      return;
    }

    addItemToInvoice(item);
  };

  const scanBarcode = () => {
    if (!caps.canBarcode) return;

    navigation.navigate("DistributorBarcodeScanner", {
      targetTab: "InvoicesTab",
      targetScreen: "InvoiceCreate",
    });
  };

const saveInvoice = () => {
  if (lines.length === 0) {
    Alert.alert("تنبيه", "أضف منتجات إلى الفاتورة أولاً");
    return;
  }

  // ✅ normalize lines for repo
  const payloadLines = lines.map((l) => ({
    item_uuid: l.item_uuid,
    name: l.name,
    price: Number(l.price ?? 0),
    qty: Number(l.qty ?? 1),
  }));

  try {
    if (editingUuid) {
      // ✅ update full invoice (restock old lines then deduct new)
      updateInvoiceFull(editingUuid, {
        customer_uuid: selectedCustomer?.uuid ?? null,
        customer_name: selectedCustomer?.name ?? null,
        customer_type: customerType,
        notes: null,
        lines: payloadLines,
      });

      Alert.alert("تم", "تم تحديث الفاتورة", [
        {
          text: "عرض الفاتورة",
          onPress: () =>
            navigation.replace("InvoiceDetails", { invoice_uuid: editingUuid }),
        },
        { text: "رجوع", onPress: () => navigation.goBack() },
      ]);
      return;
    }

    // ✅ create invoice (deduct stock)
    const invoiceUuid = createInvoice({
      customer_uuid: selectedCustomer?.uuid ?? null,
      customer_name: selectedCustomer?.name ?? null,
      customer_type: customerType,
      notes: null,
      lines: payloadLines,
    });

    Alert.alert("تم", "تم حفظ الفاتورة", [
      {
        text: "عرض الفاتورة",
        onPress: () =>
          navigation.replace("InvoiceDetails", { invoice_uuid: invoiceUuid }),
      },
      { text: "رجوع", onPress: () => navigation.goBack() },
    ]);
  } catch (e) {
    const msg = String(e?.message || "");

    if (msg === "INSUFFICIENT_STOCK") {
      Alert.alert("مخزون غير كافي", "في منتج كميته أقل من المطلوب.");
      return;
    }

    Alert.alert("خطأ", "حدث خطأ أثناء حفظ الفاتورة");
  }
};


  return (
    <Screen>
      {/* Top bar */}
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <AppText bold>رجوع</AppText>
        </Pressable>

        <AppText bold style={{ fontSize: 18 }}>
          {editingUuid ? "تعديل فاتورة" : "فاتورة جديدة"}
        </AppText>

        <View style={{ width: 60 }} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 160 }}>
        {/* ✅ Customer */}
        <Card>
          <View style={styles.rowBetween}>
            <AppText bold style={{ fontSize: 16 }}>الزبون</AppText>

            <Pressable
              onPress={() => setCustomerUuid(null)}
              style={[
                styles.pill,
                !customerUuid && {
                  backgroundColor: theme.colors.primary,
                  borderColor: theme.colors.primary,
                },
              ]}
            >
              <AppText bold style={{ color: !customerUuid ? "#fff" : theme.colors.text }}>
                بدون زبون
              </AppText>
            </Pressable>
          </View>

          <View style={{ height: 10 }} />

          <AppInput
            label="بحث زبون"
            value={customerQ}
            onChangeText={setCustomerQ}
            placeholder="اكتب اسم الزبون..."
          />

          <View style={{ height: 10 }} />

          <FlatList
            data={customers.slice(0, 8)}
            keyExtractor={(x) => x.uuid}
            contentContainerStyle={{ gap: 10 }}
            style={{ maxHeight: 220 }}
            nestedScrollEnabled
            renderItem={({ item }) => {
              const active = customerUuid === item.uuid;
              return (
                <Pressable
                  onPress={() => setCustomerUuid(item.uuid)}
                  style={[
                    styles.customerRow,
                    active && {
                      borderColor: theme.colors.primary,
                      backgroundColor: "#EEF2FF",
                    },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <AppText bold numberOfLines={1}>
                      {item.name}
                    </AppText>
                    {!!item.phone && (
                      <AppText style={{ color: theme.colors.muted, marginTop: 2 }}>
                        {item.phone}
                      </AppText>
                    )}
                  </View>

                  <View style={[styles.selectMini, active && { backgroundColor: theme.colors.primary }]}>
                    <AppText bold style={{ color: "#fff" }}>
                      {active ? "✓" : "اختيار"}
                    </AppText>
                  </View>
                </Pressable>
              );
            }}
            ListEmptyComponent={
              <View style={{ paddingVertical: 14, alignItems: "center" }}>
                <AppText style={{ color: theme.colors.muted }}>لا يوجد زبائن</AppText>
              </View>
            }
          />

          {!!selectedCustomer && (
            <>
              <View style={{ height: 10 }} />
              <AppText style={{ color: theme.colors.muted }}>
                الزبون المحدد: <AppText bold>{selectedCustomer.name}</AppText>
              </AppText>
            </>
          )}
        </Card>

        <View style={{ height: 10 }} />

        {/* ✅ Retail/Wholesale */}
        <View style={styles.switchRow}>
          <Pressable
            onPress={() => setCustomerType("RETAIL")}
            style={[styles.switchPill, customerType === "RETAIL" && styles.switchPillActive]}
          >
            <AppText bold style={[styles.switchText, customerType === "RETAIL" && styles.switchTextActive]}>
              تجزئة
            </AppText>
          </Pressable>

          <Pressable
            onPress={() => setCustomerType("WHOLESALE")}
            style={[styles.switchPill, customerType === "WHOLESALE" && styles.switchPillActive]}
          >
            <AppText bold style={[styles.switchText, customerType === "WHOLESALE" && styles.switchTextActive]}>
              جملة
            </AppText>
          </Pressable>
        </View>

        {/* ✅ Add mode */}
        <View style={styles.switchRow}>
          <Pressable
            onPress={() => setMode("pick")}
            style={[styles.switchPill, mode === "pick" && styles.switchPillActive]}
          >
            <AppText bold style={[styles.switchText, mode === "pick" && styles.switchTextActive]}>
              اختيار منتج
            </AppText>
          </Pressable>

          <Pressable
            onPress={() => setMode("barcode")}
            style={[styles.switchPill, mode === "barcode" && styles.switchPillActive]}
          >
            <AppText bold style={[styles.switchText, mode === "barcode" && styles.switchTextActive]}>
              باركود
            </AppText>
          </Pressable>
        </View>

        {/* ====== PICK MODE ====== */}
        {mode === "pick" ? (
          <Card>
            <AppText bold style={{ fontSize: 16 }}>اختيار منتج</AppText>
            <View style={{ height: 10 }} />

            <AppInput label="بحث" value={q} onChangeText={setQ} placeholder="اكتب اسم المنتج..." />

            <View style={{ height: 10 }} />

            <FlatList
              data={items}
              keyExtractor={(x) => x.uuid}
              contentContainerStyle={{ gap: 10, paddingBottom: 10 }}
              style={{ maxHeight: 240 }}
              nestedScrollEnabled
             renderItem={({ item }) => {
  const stock = Number(item.qty ?? 0);
  const out = stock <= 0;

  return (
    <Pressable
      onPress={() => {
        if (out) return;
        addItemToInvoice(item);
      }}
      style={[
        styles.pickRow,
        out && { opacity: 0.5 },
      ]}
    >
      <View style={{ flex: 1 }}>
        <AppText bold numberOfLines={1}>{item.name}</AppText>

        <AppText style={{ color: theme.colors.muted, marginTop: 2 }}>
          مخزون: {fmt(stock)}  |  السعر ({customerType === "WHOLESALE" ? "جملة" : "تجزئة"}):{" "}
          {fmt(getPriceForCustomerType(item))}
        </AppText>

        {out && (
          <AppText style={{ color: theme.colors.danger, marginTop: 4 }}>
            نفد المخزون — لا يمكن الإضافة
          </AppText>
        )}
      </View>

      <View style={[styles.addMini, out && { backgroundColor: theme.colors.border }]}>
        <AppText bold style={{ color: "#fff" }}>{out ? "نفد" : "+ إضافة"}</AppText>
      </View>
    </Pressable>
  );
}}

              ListEmptyComponent={
                <View style={{ paddingVertical: 14, alignItems: "center" }}>
                  <AppText style={{ color: theme.colors.muted }}>لا يوجد منتجات مطابقة</AppText>
                </View>
              }
            />
          </Card>
        ) : (
          <Card>
            <AppText bold style={{ fontSize: 16 }}>إضافة بالباركود</AppText>
            <View style={{ height: 10 }} />

            {caps.canBarcode ? (
              <>
                <AppText style={{ color: theme.colors.muted }}>
                  اضغط “مسح بالكاميرا” ووجّه على الباركود ليتم إضافة المنتج تلقائياً.
                </AppText>

                <View style={{ height: 12 }} />

                <AppButton title="مسح بالكاميرا" onPress={scanBarcode} style={{ height: 52 }} />
              </>
            ) : (
              <ProLock title="إضافة بالباركود (Pro)" subtitle="فعّل Pro حتى تمسح الباركود وتضيف المنتج مباشرة بالفاتورة." />
            )}
          </Card>
        )}

        <View style={{ height: 10 }} />

        {/* Lines */}
        <Card>
          <View style={styles.rowBetween}>
            <AppText bold style={{ fontSize: 16 }}>بنود الفاتورة</AppText>
            <AppText style={{ color: theme.colors.muted }}>عدد: {lines.length}</AppText>
          </View>

          <View style={{ height: 10 }} />

          <FlatList
            data={lines}
            keyExtractor={(x) => x.item_uuid}
            contentContainerStyle={{ gap: 10, paddingBottom: 10 }}
            nestedScrollEnabled
            renderItem={({ item }) => (
              <View style={styles.lineRow}>
                <View style={styles.rowBetween}>
                  <AppText bold style={{ flex: 1 }} numberOfLines={1}>
                    {item.name}
                  </AppText>

                  <Pressable
                    onPress={() => setLines((prev) => prev.filter((x) => x.item_uuid !== item.item_uuid))}
                    style={styles.delPill}
                  >
                    <AppText bold style={{ color: theme.colors.danger }}>حذف</AppText>
                  </Pressable>
                </View>

                <View style={[styles.rowBetween, { marginTop: 8 }]}>
                  <AppText style={{ color: theme.colors.muted }}>
                    سعر: {fmt(item.price)}
                  </AppText>

                  <View style={styles.qtyBox}>
                    <Pressable onPress={() => changeQty(item.item_uuid, -1)} style={styles.qtyBtn}>
                      <AppText bold>-</AppText>
                    </Pressable>

                    <AppText bold style={{ minWidth: 24, textAlign: "center" }}>
                      {item.qty}
                    </AppText>

                    <Pressable onPress={() => changeQty(item.item_uuid, +1)} style={styles.qtyBtn}>
                      <AppText bold>+</AppText>
                    </Pressable>
                  </View>

                  <AppText bold>{fmt(item.subtotal)}</AppText>
                </View>
              </View>
            )}
            ListEmptyComponent={
              <View style={{ paddingVertical: 18, alignItems: "center" }}>
                <AppText style={{ color: theme.colors.muted }}>
                  لا يوجد بنود بعد — اختر منتج أو أضف بالباركود
                </AppText>
              </View>
            }
          />
        </Card>
      </ScrollView>

      {/* Bottom total + save */}
      <View style={styles.bottomBar}>
        <Card style={{ paddingVertical: 12 }}>
          <View style={styles.rowBetween}>
            <AppText style={{ color: theme.colors.muted }}>الإجمالي</AppText>
            <AppText bold style={{ fontSize: 18 }}>{fmt(total)}</AppText>
          </View>
        </Card>

        <View style={{ height: 10 }} />

        <AppButton title={editingUuid ? "تحديث الفاتورة" : "حفظ الفاتورة"} onPress={saveInvoice} />
      </View>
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

  pill: {
    paddingHorizontal: 12,
    height: 36,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
    alignItems: "center",
    justifyContent: "center",
  },

  switchRow: {
    flexDirection: "row-reverse",
    gap: 10,
    marginBottom: 10,
  },
  switchPill: {
    flex: 1,
    height: 44,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  switchPillActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  switchText: { color: theme.colors.text },
  switchTextActive: { color: "#fff" },

  customerRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.bg,
    borderRadius: theme.radius.md,
    padding: 12,
  },
  selectMini: {
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 14,
    height: 36,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },

  pickRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.bg,
    borderRadius: theme.radius.md,
    padding: 12,
  },
  addMini: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 14,
    height: 36,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },

  lineRow: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.bg,
    borderRadius: theme.radius.md,
    padding: 12,
    gap: 6,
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

  qtyBox: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    height: 36,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
  },
  qtyBtn: {
    width: 32,
    height: 32,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.bg,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },

  bottomBar: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 16,
  },
});
