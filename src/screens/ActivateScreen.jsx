import React, { useEffect, useMemo, useState, useCallback } from "react";
import { View, Alert, StyleSheet, Pressable, Linking } from "react-native";

import Screen from "../components/Screen";
import Card from "../components/Card";
import AppText from "../components/AppText";
import AppInput from "../components/AppInput";
import AppButton from "../components/AppButton";

import { db, nowISO } from "../db/database";
import { theme } from "../theme/theme";

import { getStableDeviceId } from "../utils/deviceId";
import { verifyActivationCode } from "../utils/licenseVerify";

const SUPPORT_PHONE = "+963988141718";

function waLink(phone, text) {
  const digits = String(phone).replace(/[^\d+]/g, "");
  const msg = encodeURIComponent(text || "");
  return `https://wa.me/${digits.replace("+", "")}?text=${msg}`;
}

export default function ActivateScreen({ onActivated }) {
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);

  const [deviceId, setDeviceId] = useState("");
  const [loadingId, setLoadingId] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const id = await getStableDeviceId();
        if (mounted) setDeviceId(id);
      } catch (e) {
        if (mounted) setDeviceId("DVC-UNKNOWN");
      } finally {
        if (mounted) setLoadingId(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // ✅ BASIC مجاني — شاشة التفعيل فقط للترقية إلى PRO
  const intro = useMemo(
    () => ({
      title: "ترقية إلى PRO",
      subtitle:
        "خطة BASIC مجانية وتعمل بدون تفعيل. إذا بدك ميزات PRO (نسخ احتياطي، PDF، صور فواتير...) فعّلها بكود مرتبط بجهازك.",
      bullets: [
        "خطة BASIC مجانية بالكامل",
        "كل البيانات محفوظة على جهازك (Offline)",
        "تفعيل PRO آمن ومرتبط بمعرّف الجهاز",
      ],
    }),
    []
  );

  const openWhatsApp = useCallback(async () => {
    const msg =
      `مرحبا، بدي تفعيل PRO.\n` +
      `ID الجهاز: ${deviceId || "(غير جاهز بعد)"}\n`;

    const url = waLink(SUPPORT_PHONE, msg);

    try {
      const can = await Linking.canOpenURL(url);
      if (!can) {
        Alert.alert("تنبيه", "تعذر فتح واتساب على هذا الجهاز.");
        return;
      }
      await Linking.openURL(url);
    } catch {
      Alert.alert("تنبيه", "تعذر فتح واتساب.");
    }
  }, [deviceId]);

  // ✅ متابعة مجانية (BASIC) بدون أي كود
  const continueFree = useCallback(() => {
    try {
      db.runSync(
        `UPDATE license
         SET is_activated=1,
             plan='BASIC',
             license_key=NULL,
             device_id=?,
             activated_at=?
         WHERE id=1`,
        [deviceId || null, nowISO()]
      );

      onActivated?.();
    } catch (e) {
      Alert.alert("خطأ", "تعذر بدء الخطة المجانية. حاول مرة ثانية.");
    }
  }, [deviceId, onActivated]);

  // ✅ تفعيل PRO فقط
  const activatePro = useCallback(() => {
    if (busy) return;

    const finalKey = String(key || "").trim();
    if (!finalKey) {
      Alert.alert("تنبيه", "ألصق كود التفعيل أولاً");
      return;
    }

    const res = verifyActivationCode(finalKey, deviceId);

    if (!res.ok) {
      const msg =
        res.reason === "device_mismatch"
          ? "هذا الكود ليس لهذا الجهاز."
          : res.reason === "missing_public_key"
          ? "لم يتم ضبط Public Key داخل التطبيق بعد."
          : "الكود غير صحيح. تواصل معنا للحصول على كود صحيح.";
      Alert.alert("فشل التفعيل", msg);
      return;
    }

    // ✅ نقبل PRO فقط
    if (String(res.plan || "").toUpperCase() !== "PRO") {
      Alert.alert("تنبيه", "هذا الكود ليس PRO. خطة BASIC مجانية ولا تحتاج تفعيل.");
      return;
    }

    try {
      setBusy(true);

      db.runSync(
        `UPDATE license
         SET is_activated=1,
             plan='PRO',
             license_key=?,
             device_id=?,
             activated_at=?
         WHERE id=1`,
        [finalKey.toUpperCase(), deviceId || null, nowISO()]
      );

      onActivated?.();
    } catch (e) {
      Alert.alert("خطأ", "تعذر حفظ التفعيل. حاول مرة ثانية.");
    } finally {
      setBusy(false);
    }
  }, [busy, key, deviceId, onActivated]);

  return (
    <Screen style={{ justifyContent: "center" , paddingTop: 32 }}>
      <View style={{ gap: 12 }}>
        {/* Header */}
        <View style={{ alignItems: "center", gap: 6 }}>
          <AppText bold style={{ fontSize: 26 }}>{intro.title}</AppText>
          <AppText style={{ color: theme.colors.muted, textAlign: "center", lineHeight: 18 }}>
            {intro.subtitle}
          </AppText>
        </View>

        {/* Info */}
        <Card>
          {intro.bullets.map((b, idx) => (
            <View key={idx} style={styles.bulletRow}>
              <View style={styles.dot} />
              <AppText style={styles.bulletText}>{b}</AppText>
            </View>
          ))}
        </Card>

        {/* Free Plan */}
        <Card>
          <AppText bold style={{ fontSize: 16 }}>الخطة المجانية (BASIC)</AppText>
          <AppText style={{ color: theme.colors.muted, marginTop: 6, lineHeight: 18 }}>
            يمكنك استخدام التطبيق الآن مجاناً. ويمكنك الترقية إلى PRO لاحقاً من داخل التطبيق.
          </AppText>

          <View style={{ height: 10 }} />

          <AppButton
            title="متابعة مجاناً (BASIC)"
            onPress={continueFree}
            disabled={loadingId}
          />
        </Card>

        {/* Device ID + WhatsApp */}
        <Card>
          <AppText bold style={{ fontSize: 16 }}>معرّف جهازك (لـ PRO)</AppText>
          <AppText style={{ color: theme.colors.muted, marginTop: 6, lineHeight: 18 }}>
            إذا بدك PRO، ابعت هذا المعرّف للدعم لنصدر لك كود تفعيل مخصص لجهازك.
          </AppText>

          <View style={{ height: 10 }} />

          <View style={styles.deviceBox}>
            <AppText bold style={{ fontSize: 16 }}>{loadingId ? "..." : deviceId}</AppText>
          </View>

          <View style={{ height: 10 }} />

          <AppButton
            title="تواصل معنا (واتساب)"
            variant="outline"
            onPress={openWhatsApp}
          />
        </Card>

        {/* PRO Activation */}
        <Card>
          <AppText bold style={{ fontSize: 16 }}>ألصق كود تفعيل PRO</AppText>
          <View style={{ height: 10 }} />

          <AppInput
            label="كود PRO"
            value={key}
            onChangeText={setKey}
            placeholder="ACT-...."
            autoCapitalize="characters"
            autoCorrect={false}
          />

          <View style={{ height: 12 }} />

          <AppButton
            title={busy ? "جاري التفعيل..." : "تفعيل PRO"}
            onPress={activatePro}
            disabled={busy || loadingId}
          />
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  bulletRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    direction: "rtl",
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 99,
    backgroundColor: theme.colors.primary,
  },
  bulletText: { flex: 1, lineHeight: 18 },

  deviceBox: {
    height: 52,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.bg,
    alignItems: "center",
    justifyContent: "center",
  },
});
