import React from "react";
import { Text } from "react-native";
import { theme } from "../theme/theme";

export default function AppText({ children, style, bold = false, ...props }) {
  return (
    <Text
      {...props}
      style={[
        {
          fontFamily: bold ? theme.font.bold : theme.font.regular,
          color: theme.colors.text,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
