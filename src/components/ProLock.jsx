import React from "react";
import { View, Pressable, StyleSheet, Alert } from "react-native";
import Card from "./Card";
import AppText from "./AppText";
import { theme } from "../theme/theme";

export default function ProLock({
  title = "ميزة مدفوعة",
  subtitle = "هذه الميزة متاحة في خطة Pro",
  onUpgrade,
  style,
}) {
  const handleUpgrade = () => {
    if (onUpgrade) {
      onUpgrade();
      return;
    }

    Alert.alert(
      "ترقية إلى Pro",
      "هذه الميزة متاحة في خطة Pro.\nأدخل كود التفعيل للترقية.",
      [{ text: "تمام" }]
    );
  };

  return (
    <Card style={[styles.card, style]}>
      <View style={styles.textWrap}>
        <AppText bold style={styles.title}>
          🔒 {title}
        </AppText>
        <AppText style={styles.subtitle}>{subtitle}</AppText>
      </View>

      <Pressable onPress={handleUpgrade} style={styles.button}>
        <AppText bold style={styles.buttonText}>ترقية</AppText>
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  textWrap: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 16,
  },
  subtitle: {
    color: theme.colors.muted,
    fontSize: 13,
  },
  button: {
    backgroundColor: theme.colors.primary,
    height: 42,
    paddingHorizontal: 16,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: {
    color: "#fff",
    fontSize: 14,
  },
});
