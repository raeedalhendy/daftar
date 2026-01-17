import React from "react";
import { View, StyleSheet, Pressable } from "react-native";

import Screen from "../../components/Screen";
import AppText from "../../components/AppText";
import ProLock from "../../components/ProLock";
import { theme } from "../../theme/theme";

export default function LedgerTopDebtorsLockedScreen({ navigation }) {
  return (
    <Screen>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <AppText bold>رجوع</AppText>
        </Pressable>
        <AppText bold style={{ fontSize: 18 }}>أكبر 10 ديون</AppText>
        <View style={{ width: 60 }} />
      </View>

      <ProLock
        title="أكبر 10 ديون (Pro)"
        subtitle="فعّل Pro لتعرض أكبر الزبائن مديونية وترتيبهم حسب الرصيد."
      />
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
});
