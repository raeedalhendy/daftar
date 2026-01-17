import React from "react";
import { View, StatusBar } from "react-native";
import { theme } from "../theme/theme";

export default function Screen({ children, style }) {
  return (
    <View style={[{ flex: 1, backgroundColor: theme.colors.bg, padding: 16 }, style]}>
      <StatusBar barStyle="dark-content" />
      {children}
    </View>
  );
}
