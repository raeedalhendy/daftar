import React from "react";
import { View } from "react-native";
import { theme } from "../theme/theme";

export default function Card({ children, style }) {
  return (
    <View
      style={[
        {
          backgroundColor: theme.colors.card,
          borderRadius: theme.radius.lg,
          padding: 14,
          borderWidth: 1,
          borderColor: theme.colors.border,
          ...theme.shadow.card,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
