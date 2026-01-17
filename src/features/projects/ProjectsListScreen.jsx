import React, { useCallback, useEffect, useState } from "react";
import { View, StyleSheet, Pressable, Alert, ScrollView } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

import Screen from "../../components/Screen";
import Card from "../../components/Card";
import AppText from "../../components/AppText";
import AppButton from "../../components/AppButton";
import { theme } from "../../theme/theme";

import { p_listProjects } from "./projects.repo";

function ProjectCard({ item, onPress }) {
  return (
    <Pressable onPress={onPress}>
      <Card style={styles.card}>
        <View style={styles.row}>
          <View style={styles.iconWrap}>
            <MaterialCommunityIcons name="home-city" size={22} color="#fff" />
          </View>

          <View style={{ flex: 1 }}>
            <AppText bold style={{ fontSize: 16 }} numberOfLines={1}>
              {item.title}
            </AppText>

            <AppText style={{ color: theme.colors.muted, marginTop: 4 }} numberOfLines={2}>
              {item.client_name ? `العميل: ${item.client_name}` : "بدون عميل"}{" "}
              {item.location ? `• ${item.location}` : ""}
            </AppText>

            <View style={{ marginTop: 8, flexDirection: "row-reverse", gap: 8 }}>
              <View style={styles.pill}>
                <AppText style={{ fontSize: 12, color: "#111827" }}>
                  {item.status === "DONE" ? "مكتمل" : item.status === "PAUSED" ? "متوقف" : "جاري"}
                </AppText>
              </View>

              {item.budget != null && (
                <View style={styles.pill}>
                  <AppText style={{ fontSize: 12, color: "#111827" }}>ميزانية: {Number(item.budget)}</AppText>
                </View>
              )}
            </View>
          </View>

          <Ionicons name="chevron-back" size={20} color={theme.colors.muted} />
        </View>
      </Card>
    </Pressable>
  );
}

export default function ProjectsListScreen({ navigation }) {
  const [rows, setRows] = useState([]);

  const load = useCallback(() => {
    const data = p_listProjects();
    setRows(data || []);
  }, []);

  useEffect(() => {
    load();
    const unsub = navigation.addListener("focus", load);
    return unsub;
  }, [navigation, load]);

  const goAdd = useCallback(() => {
    // لاحقاً:
    navigation.navigate("ProjectForm");
  }, [navigation]);

  const goDetails = useCallback(
    (uuid) => navigation.navigate("ProjectDetails", { uuid }),
    [navigation]
  );

  return (
    <Screen>
      <View style={styles.top}>
        <AppText bold style={{ fontSize: 18 }}>
          المشاريع
        </AppText>
        <AppText style={{ color: theme.colors.muted, marginTop: 6 }}>
          اختر مشروع لتشوف المصاريف والدفعات والربح.
        </AppText>
      </View>

      <AppButton title="إضافة مشروع" onPress={goAdd} />

      <View style={{ height: 12 }} />

      <ScrollView contentContainerStyle={{ paddingBottom: 20 }}>
        {rows.length === 0 ? (
          <Card style={styles.empty}>
            <AppText style={{ color: theme.colors.muted }}>
              لا يوجد مشاريع بعد. اضغط “إضافة مشروع”.
            </AppText>
          </Card>
        ) : (
          <View style={{ gap: 10 }}>
            {rows.map((x) => (
              <ProjectCard key={x.uuid} item={x} onPress={() => goDetails(x.uuid)} />
            ))}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: {
    marginBottom: 12,
    direction: "rtl",
  },
  card: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: 14,
    paddingHorizontal: 12,
  },
  row: {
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
  pill: {
    paddingHorizontal: 10,
    height: 26,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EEF2FF",
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  empty: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 14,
  },
});
