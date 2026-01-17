import React, { useCallback, useMemo } from "react";
import { View, StyleSheet, Pressable, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import AppButton from "../../components/AppButton";
import { theme } from "../../theme/theme";

import { getPlan } from "../../utils/entitlements";
import {
  p_getProject,
  p_getProjectSummary,
  p_listExpensesAll,
  p_listPaymentsAll,
  p_reportAllProjects,
} from "./projects.repo";

function esc(s) {
  return String(s || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function money(n) {
  return Number(n || 0).toLocaleString("en-US");
}

function baseHtml(title, body) {
  return `
  <html dir="rtl">
    <head>
      <meta charset="utf-8" />
      <style>
        body { font-family: Arial, sans-serif; padding: 18px; color: #111827; }
        h1 { font-size: 18px; margin: 0 0 12px; }
        .muted { color: #6B7280; font-size: 12px; }
        .grid { display:flex; gap:10px; margin: 12px 0; }
        .box { flex:1; border: 1px solid #E5E7EB; border-radius: 12px; padding: 10px; background: #F9FAFB; }
        .k { font-size: 12px; color:#6B7280; }
        .v { font-size: 16px; font-weight: 700; margin-top: 4px; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        th, td { border: 1px solid #E5E7EB; padding: 8px; font-size: 12px; }
        th { background: #F3F4F6; text-align: right; }
        .right { text-align: right; }
        .center { text-align:center; }
      </style>
    </head>
    <body>
      <h1>${esc(title)}</h1>
      ${body}
    </body>
  </html>
  `;
}

async function printAndShare(html, fileName) {
  const { uri } = await Print.printToFileAsync({ html });
  if (!(await Sharing.isAvailableAsync())) {
    Alert.alert("مشاركة غير متاحة", "مشاركة الملفات غير مدعومة على هذا الجهاز.");
    return;
  }
  await Sharing.shareAsync(uri, { dialogTitle: fileName });
}

export default function ProjectsExportScreen({ navigation, route }) {
  const project_uuid = route?.params?.project_uuid || null;

  const plan = useMemo(getPlan, []);
  const isPro = String(plan || "").toUpperCase() === "PRO";

  const exportProjectPdf = useCallback(async () => {
    if (!isPro) return;
    if (!project_uuid) {
      Alert.alert("تنبيه", "لا يوجد مشروع محدد للتصدير.");
      return;
    }

    const p = p_getProject(project_uuid);
    if (!p) {
      Alert.alert("تنبيه", "المشروع غير موجود.");
      return;
    }

    const summary = p_getProjectSummary(project_uuid);
    const expenses = p_listExpensesAll(project_uuid);
    const payments = p_listPaymentsAll(project_uuid);

    const expRows = (expenses || [])
      .map(
        (x) => `
        <tr>
          <td class="right">${esc(x.category || "مصروف")}</td>
          <td class="right">${esc(x.vendor_name || "")}</td>
          <td class="right">${esc(x.notes || "")}</td>
          <td class="center">${money(x.amount)}</td>
          <td class="center">${esc((x.created_at || "").slice(0, 10))}</td>
        </tr>`
      )
      .join("");

    const payRows = (payments || [])
      .map(
        (x) => `
        <tr>
          <td class="right">${esc(x.method || "دفعة")}</td>
          <td class="right">${esc(x.notes || "")}</td>
          <td class="center">${money(x.amount)}</td>
          <td class="center">${esc((x.created_at || "").slice(0, 10))}</td>
        </tr>`
      )
      .join("");

    const body = `
      <div class="muted">
        العميل: ${esc(p.client_name || "-")} • الموقع: ${esc(p.location || "-")} • الحالة: ${esc(p.status || "-")}
      </div>

      <div class="grid">
        <div class="box"><div class="k">إجمالي المصاريف</div><div class="v">${money(summary.total_expenses)}</div></div>
        <div class="box"><div class="k">إجمالي الدفعات</div><div class="v">${money(summary.total_payments)}</div></div>
        <div class="box"><div class="k">الصافي</div><div class="v">${money(summary.net)}</div></div>
      </div>

      <h2 style="font-size:14px;margin:14px 0 6px;">المصاريف</h2>
      <table>
        <thead>
          <tr>
            <th>التصنيف</th>
            <th>المورد</th>
            <th>ملاحظات</th>
            <th class="center">المبلغ</th>
            <th class="center">التاريخ</th>
          </tr>
        </thead>
        <tbody>
          ${expRows || `<tr><td colspan="5" class="center">لا يوجد مصاريف</td></tr>`}
        </tbody>
      </table>

      <h2 style="font-size:14px;margin:14px 0 6px;">الدفعات</h2>
      <table>
        <thead>
          <tr>
            <th>الطريقة</th>
            <th>ملاحظات</th>
            <th class="center">المبلغ</th>
            <th class="center">التاريخ</th>
          </tr>
        </thead>
        <tbody>
          ${payRows || `<tr><td colspan="4" class="center">لا يوجد دفعات</td></tr>`}
        </tbody>
      </table>
    `;

    const html = baseHtml(`تقرير مشروع: ${p.title}`, body);
    await printAndShare(html, `Project_${p.title}.pdf`);
  }, [isPro, project_uuid]);

  const exportAllProjectsPdf = useCallback(async () => {
    if (!isPro) return;

    const rows = p_reportAllProjects() || [];
    const totalExpenses = rows.reduce((s, r) => s + Number(r.total_expenses || 0), 0);
    const totalPayments = rows.reduce((s, r) => s + Number(r.total_payments || 0), 0);
    const net = totalPayments - totalExpenses;

    const tableRows = rows
      .map(
        (x) => `
        <tr>
          <td class="right">${esc(x.title)}</td>
          <td class="right">${esc(x.client_name || "")}</td>
          <td class="center">${money(x.total_expenses)}</td>
          <td class="center">${money(x.total_payments)}</td>
          <td class="center">${money(x.net)}</td>
        </tr>`
      )
      .join("");

    const body = `
      <div class="grid">
        <div class="box"><div class="k">إجمالي المصاريف</div><div class="v">${money(totalExpenses)}</div></div>
        <div class="box"><div class="k">إجمالي الدفعات</div><div class="v">${money(totalPayments)}</div></div>
        <div class="box"><div class="k">الصافي</div><div class="v">${money(net)}</div></div>
      </div>

      <table>
        <thead>
          <tr>
            <th>المشروع</th>
            <th>العميل</th>
            <th class="center">مصاريف</th>
            <th class="center">دفعات</th>
            <th class="center">صافي</th>
          </tr>
        </thead>
        <tbody>
          ${tableRows || `<tr><td colspan="5" class="center">لا يوجد مشاريع</td></tr>`}
        </tbody>
      </table>
    `;

    const html = baseHtml("تقرير كل المشاريع", body);
    await printAndShare(html, "All_Projects.pdf");
  }, [isPro]);

  if (!isPro) {
    return (
      <Screen>
        <View style={styles.topBar}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-forward" size={18} color={theme.colors.text} />
          </Pressable>
          <AppText bold style={{ fontSize: 18 }}>تصدير PDF (PRO)</AppText>
          <View style={{ width: 44 }} />
        </View>

        <Card style={styles.lockCard}>
          <AppText bold style={{ fontSize: 16 }}>هذه الميزة متاحة في Pro</AppText>
          <AppText style={{ color: theme.colors.muted, marginTop: 8, lineHeight: 18 }}>
            فعّل Pro لتصدير تقارير PDF للمشروع أو لكل المشاريع.
          </AppText>
        </Card>
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-forward" size={18} color={theme.colors.text} />
        </Pressable>
        <AppText bold style={{ fontSize: 18 }}>تصدير PDF (PRO)</AppText>
        <View style={{ width: 44 }} />
      </View>

      <AppButton title="تصدير PDF للمشروع الحالي" onPress={exportProjectPdf} />
      <View style={{ height: 10 }} />
      <AppButton title="تصدير PDF لكل المشاريع" onPress={exportAllProjectsPdf} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
    direction: "rtl",
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  lockCard: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 14,
  },
});
