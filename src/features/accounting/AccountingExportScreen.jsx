import React, { useMemo, useState, useCallback } from "react";
import { View, StyleSheet, Pressable, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import AppButton from "../../components/AppButton";
import ProLock from "../../components/ProLock";
import { theme } from "../../theme/theme";

import { getPlan } from "../../utils/entitlements";
import {
  createFullBackupZip,
  shareBackupFile,
  pickBackupZipFile,
  restoreFullBackupZip,
} from "../../utils/backup.repo";

export default function AccountingExportScreen({ navigation }) {
  const plan = useMemo(getPlan, []);
  const isPro = String(plan || "").toUpperCase() === "PRO";
  const [busy, setBusy] = useState(false);

  const doBackup = useCallback(async () => {
    try {
      setBusy(true);
      const { outPath } = await createFullBackupZip({ appName: "MyApp", plan });
      Alert.alert("تم", "تم إنشاء النسخة الاحتياطية", [
        {
          text: "مشاركة/حفظ",
          onPress: async () => {
            try {
              await shareBackupFile(outPath);
            } catch (e) {
              Alert.alert("تنبيه", "تعذر المشاركة على هذا الجهاز");
            }
          },
        },
        { text: "موافق" },
      ]);
    } catch (e) {
      Alert.alert("خطأ", String(e?.message || e));
      console.log("خطأ", String(e?.message || e))
    } finally {
      setBusy(false);
    }
  }, [plan]);

  const doRestore = useCallback(async () => {
    try {
      Alert.alert(
        "تأكيد",
        "الاسترجاع سيستبدل كل قواعد البيانات. الأفضل تعمل إعادة تشغيل للتطبيق بعد الاسترجاع.\nمتابعة؟",
        [
          { text: "إلغاء", style: "cancel" },
          {
            text: "متابعة",
            style: "destructive",
            onPress: async () => {
              try {
                setBusy(true);
                const uri = await pickBackupZipFile();
                if (!uri) {
                  setBusy(false);
                  return;
                }
                const meta = await restoreFullBackupZip(uri);
                Alert.alert(
                  "تم",
                  "تم الاسترجاع بنجاح ✅\n(الآن أعد تشغيل التطبيق للتأكد أن كل الاتصالات القديمة بالـ DB انغلقت)",
                  [{ text: "موافق" }]
                );
              } catch (e) {
                Alert.alert("خطأ", String(e?.message || e));
              } finally {
                setBusy(false);
              }
            },
          },
        ]
      );
    } catch (e) {
      Alert.alert("خطأ", String(e?.message || e));
      setBusy(false);
    }
  }, []);

  return (
    <Screen>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <AppText bold>رجوع</AppText>
        </Pressable>

        <AppText bold style={{ fontSize: 18 }}>النسخ الاحتياطي</AppText>

        <View style={{ width: 60 }} />
      </View>

      {!isPro ? (
        <ProLock
          title="نسخ احتياطي / استرجاع (Pro)"
          subtitle="هذه الميزة تعمل نسخة كاملة لكل الأوضاع وتسترجعها. فعّل Pro للمتابعة."
        />
      ) : (
        <>
          <Card>
            <AppText bold style={{ fontSize: 16 }}>نسخة كاملة (Offline)</AppText>
            <AppText style={{ color: theme.colors.muted, marginTop: 8, lineHeight: 18 }}>
              ينشئ ملف ZIP يحتوي قواعد البيانات لكل الأوضاع (الموزع + دفتر الديون + المحاسبة) ويمكنك حفظه أو مشاركته.
            </AppText>
          </Card>

          <View style={{ height: 10 }} />

          <Card>
            <AppButton
              title={busy ? "جاري..." : "إنشاء نسخة احتياطية"}
              onPress={doBackup}
              disabled={busy}
            />
            <View style={{ height: 10 }} />
            <AppButton
              title={busy ? "جاري..." : "استرجاع نسخة احتياطية"}
              variant="outline"
              onPress={doRestore}
              disabled={busy}
            />
          </Card>

          <View style={{ height: 10 }} />

          <Card>
            <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 10 }}>
              <Ionicons name="warning" size={20} color={theme.colors.danger} />
              <AppText bold style={{ color: theme.colors.danger }}>
                ملاحظة مهمة
              </AppText>
            </View>
            <AppText style={{ color: theme.colors.muted, marginTop: 8, lineHeight: 18 }}>
              بعد الاسترجاع، الأفضل تعمل إعادة تشغيل للتطبيق حتى ما يضل في اتصال قديم مفتوح على ملفات SQLite.
            </AppText>
          </Card>
        </>
      )}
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
});
