import React from "react";
import { View, StyleSheet, Pressable } from "react-native";
import Screen from "../../components/Screen";
import AppText from "../../components/AppText";
import ProLock from "../../components/ProLock";
import { theme } from "../../theme/theme";

export default function LedgerProLockedScreen({ navigation, route }) {
  const title = route?.params?.title || "ميزة Pro";

  return (
    <Screen>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <AppText bold>رجوع</AppText>
        </Pressable>
        <AppText bold style={{ fontSize: 18 }}>{title}</AppText>
        <View style={{ width: 60 }} />
      </View>

      <ProLock
        title={`${title} (Pro)`}
        subtitle="فعّل Pro لاستخدام هذه الميزة."
      />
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
