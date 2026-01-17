import React, { useMemo, useState, useCallback } from "react";
import { View, StyleSheet, Pressable, Alert } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

import Screen from "../components/Screen";
import Card from "../components/Card";
import AppText from "../components/AppText";
import AppButton from "../components/AppButton";
import ProLock from "../components/ProLock";
import { theme } from "../theme/theme";

import { getPlan } from "../utils/entitlements";
import { APP_MODES, setAppMode, modeLabel, modeDescription } from "../utils/appMode.repo";

function ModeCard({ active, title, desc, icon, onPress }) {
  return (
    <Pressable onPress={onPress}>
      <Card
        style={[
          styles.modeCard,
          active && { borderColor: theme.colors.primary, backgroundColor: "#EEF2FF" },
        ]}
      >
        <View style={styles.modeTop}>
          <View style={[styles.iconWrap, active && { backgroundColor: theme.colors.primary }]}>
            {icon}
          </View>

          <View style={{ flex: 1 }}>
            <AppText bold style={{ fontSize: 16 }} numberOfLines={1}>
              {title}
            </AppText>
            <AppText style={{ color: theme.colors.muted, marginTop: 4, lineHeight: 18 }}>
              {desc}
            </AppText>
          </View>

          <View style={[styles.checkPill, active && { backgroundColor: theme.colors.primary }]}>
            <AppText bold style={{ color: "#fff" }}>{active ? "✓" : ""}</AppText>
          </View>
        </View>
      </Card>
    </Pressable>
  );
}

function ActionTile({ title, subtitle, icon, onPress, color, badge }) {
  return (
    <Pressable onPress={onPress}>
      <Card style={[styles.actionCard, { borderColor: color ?? theme.colors.border }]}>
        <View style={styles.actionTop}>
          <View style={[styles.actionIcon, { backgroundColor: color ?? theme.colors.primary }]}>
            {icon}
          </View>

          <View style={{ flex: 1 }}>
            <AppText bold style={{ fontSize: 16 }} numberOfLines={1}>
              {title}
            </AppText>
            {!!subtitle && (
              <AppText style={{ color: theme.colors.muted, marginTop: 4 }} numberOfLines={2}>
                {subtitle}
              </AppText>
            )}
          </View>

          {!!badge && (
            <View style={styles.badge}>
              <AppText bold style={{ color: "#fff", fontSize: 12 }}>
                {badge}
              </AppText>
            </View>
          )}
        </View>
      </Card>
    </Pressable>
  );
}

export default function ModeSelectScreen({ navigation, route }) {
  const allowBack = !!route?.params?.allowBack;
  const [mode, setMode] = useState(null);

  const plan = useMemo(getPlan, []);
  const isPro = String(plan || "").toUpperCase() === "PRO";

  const modes = useMemo(
    () => [
      {
        key: APP_MODES.DISTRIBUTOR,
        title: modeLabel(APP_MODES.DISTRIBUTOR),
        desc: modeDescription(APP_MODES.DISTRIBUTOR),
        icon: <MaterialCommunityIcons name="truck-fast" size={22} color="#fff" />,
      },
      {
        key: APP_MODES.LEDGER,
        title: modeLabel(APP_MODES.LEDGER),
        desc: modeDescription(APP_MODES.LEDGER),
        icon: <Ionicons name="book" size={22} color="#fff" />,
      },
      {
        key: APP_MODES.ACCOUNTING,
        title: modeLabel(APP_MODES.ACCOUNTING),
        desc: modeDescription(APP_MODES.ACCOUNTING),
        icon: <Ionicons name="stats-chart" size={22} color="#fff" />,
      },
      {
        key: APP_MODES.PROJECTS,
        title: modeLabel(APP_MODES.PROJECTS),
        desc: modeDescription(APP_MODES.PROJECTS),
        icon: <MaterialCommunityIcons name="home-city" size={22} color="#fff" />,
        },
    ],
    []
  );

  const save = useCallback(() => {
    if (!mode) {
      Alert.alert("تنبيه", "اختر وضعاً أولاً");
      return;
    }

    setAppMode(mode);

    const target =
  mode === APP_MODES.DISTRIBUTOR
    ? "DistributorHome"
    : mode === APP_MODES.LEDGER
    ? "LedgerHome"
    : mode === APP_MODES.ACCOUNTING
    ? "AccountingHome"
    : "ProjectsHome"; // ✅ NEW
    
    navigation.reset({
      index: 0,
      routes: [{ name: target }],
    });
  }, [mode, navigation]);

  const goBackup = useCallback(() => {
    if (!isPro) return;
    navigation.navigate("AccountingExport"); // شاشة النسخ الاحتياطي/الاسترجاع
  }, [navigation, isPro]);

  const goPlan = useCallback(() => {
    navigation.navigate("DevActivate");
  }, [navigation]);

  return (
    <Screen>
      {/* Top */}
      <View style={styles.topBar}>
        {allowBack ? (
          <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
            <AppText bold>رجوع</AppText>
          </Pressable>
        ) : (
          <View style={{ width: 60 }} />
        )}

        <AppText bold style={{ fontSize: 18 }}>اختر وضع التطبيق</AppText>

        <View style={{ width: 60 }} />
      </View>

      <AppText style={{ color: theme.colors.muted, marginBottom: 12, lineHeight: 18 }}>
        اختر الوضع الذي يناسب عملك. يمكنك تغييره لاحقاً.
      </AppText>

      {/* Modes */}
      <View style={{ gap: 10 }}>
        {modes.map((m) => (
          <ModeCard
            key={m.key}
            active={mode === m.key}
            title={m.title}
            desc={m.desc}
            icon={m.icon}
            onPress={() => setMode(m.key)}
          />
        ))}
      </View>

      <View style={{ height: 12 }} />

      <AppButton title="متابعة" onPress={save} />

      <View style={{ height: 14 }} />

      {/* Actions */}
      <ActionTile
        title="تغيير الخطة"
        subtitle={isPro ? "أنت على Pro" : "أنت على Basic"}
        color="#111827"
        icon={<Ionicons name="sparkles" size={22} color="#fff" />}
        onPress={goPlan}
        
      />

      <View style={{ height: 10 }} />

      {isPro ? (
        <ActionTile
          title="نسخ احتياطي / استرجاع"
          subtitle="نسخة كاملة لكل الأوضاع (Offline)"
          color="#0B1220"
          icon={<Ionicons name="download" size={22} color="#fff" />}
          badge="PRO"
          onPress={goBackup}
        />
      ) : (
        <ProLock
          title="نسخ احتياطي / استرجاع (Pro)"
          subtitle="فعّل Pro حتى تعمل نسخة كاملة لكل البيانات واسترجاعها."
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
    direction:"rtl"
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

  modeCard: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: 14,
    paddingHorizontal: 12,
    direction:"rtl"
  },
  modeTop: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#111827",
    alignItems: "center",
    justifyContent: "center",
  },
  checkPill: {
    width: 34,
    height: 34,
    borderRadius: 999,
    backgroundColor: theme.colors.text,
    alignItems: "center",
    justifyContent: "center",
  },

  actionCard: {
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 12,
  },
  actionTop: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
  },
  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 10,
    height: 26,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    
  },
});
