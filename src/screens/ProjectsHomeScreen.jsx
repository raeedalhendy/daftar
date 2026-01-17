import React, { useCallback } from "react";
import { View, StyleSheet, Pressable, Alert } from "react-native";
import { MaterialCommunityIcons, Ionicons } from "@expo/vector-icons";

import Screen from "../components/Screen";
import Card from "../components/Card";
import AppText from "../components/AppText";
import { theme } from "../theme/theme";

function Tile({ title, subtitle, icon, onPress }) {
  return (
    <Pressable onPress={onPress} style={{ flex: 1 }}>
      <Card style={styles.tile}>
        <View style={styles.tileTop}>
          <View style={styles.iconWrap}>{icon}</View>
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
        </View>
      </Card>
    </Pressable>
  );
}

export default function ProjectsHomeScreen({ navigation }) {
  const goProjects = useCallback(() => navigation.navigate("ProjectsList"), [navigation]);

  const goReports = useCallback(() => navigation.navigate("ProjectsReports"), [navigation]);
const goChangeMode = useCallback(() => {
  navigation.navigate("ModeSelect", { allowBack: true });
}, [navigation]);


  return (
    <Screen>
      <View style={styles.header}>
        <AppText bold style={{ fontSize: 20 }}>
          المشاريع / المقاولات
        </AppText>
        <AppText style={{ color: theme.colors.muted, marginTop: 6, lineHeight: 18 }}>
          تابع مصاريف كل شقة والدفعات واعرف الربح والخسارة بسرعة.
        </AppText>
      </View>

      <View style={styles.grid}>
  <Tile
    title="المشاريع"
    subtitle="إضافة/عرض مشاريع (شقق، ورش، مواقع)"
    icon={<MaterialCommunityIcons name="home-city" size={22} color="#fff" />}
    onPress={goProjects}
  />

  <Tile
    title="تقارير"
    subtitle="ملخص مصاريف ودفعات"
    icon={<Ionicons name="stats-chart" size={22} color="#fff" />}
    onPress={goReports}
  />
</View>

<View style={{ height: 12 }} />

<Tile
  title="تغيير وضع التطبيق"
  subtitle="الانتقال إلى وضع آخر (موزع، ديون، محاسبة...)"
  icon={<Ionicons name="options" size={22} color="#fff" />}
  onPress={goChangeMode}
/>

    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    marginBottom: 14,
    direction: "rtl",
  },
  grid: {
    flexDirection: "row-reverse",
    gap: 10,
  },
  tile: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: 14,
    paddingHorizontal: 12,
  },
  tileTop: {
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
});
