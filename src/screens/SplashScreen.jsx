import React, { useEffect } from "react";
import { View, StyleSheet, Image } from "react-native";
import AppText from "../components/AppText";
import { theme } from "../theme/theme";

export default function SplashScreen({ onDone, brandImage }) {
  useEffect(() => {
    const t = setTimeout(() => onDone?.(), 3200);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <View style={styles.root}>
      {/* Center */}
      <View style={styles.center}>
        {/* حط أيقونة التطبيق هون إذا بدك */}
        <Image source={require("../../assets/app.png")} style={styles.logo} />

        

        <AppText bold style={styles.title}>
  دفتر
</AppText>
<AppText style={styles.subtitleSmall}>
  إدارة المبيعات، الديون، المشاريع والمحاسبة
</AppText>
<AppText style={styles.subtitle}>
  بدون إنترنت • آمن • سهل الاستخدام
</AppText>
      </View>

      {/* Bottom: powered by */}
      <View style={styles.bottom}>
        <Image source={brandImage} style={styles.powered} resizeMode="contain" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#fff",
    justifyContent: "space-between",
    paddingVertical: 26,
    paddingHorizontal: 18,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  // إذا ما عندك لوجو جاهز، هاد placeholder ناعم
  logo: {
    width: 152,
    height: 152,
    borderRadius: 26,
    backgroundColor: "rgba(91,95,239,0.10)",
    borderWidth: 1,
    borderColor: "rgba(91,95,239,0.25)",
    alignItems: "center",
    justifyContent: "center",
  },
  dot: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: theme.colors.primary, // #5B5FEF
  },

  title: {
    fontSize: 26,
    marginTop: 14,
    color: theme.colors.text,
  },
  subtitle: {
    marginTop: 8,
    color: theme.colors.muted,
    fontSize:12
  },

  bottom: {
    alignItems: "center",
    justifyContent: "flex-end",
    paddingTop: 10,
  },
  powered: {
    width:100,
    height: 20,
  },
});
