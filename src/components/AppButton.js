import React from "react";
import { Pressable, ActivityIndicator } from "react-native";
import AppText from "./AppText";
import { theme } from "../theme/theme";

export default function AppButton({
  title,
  onPress,
  variant = "primary", // primary | outline | danger
  loading = false,
  disabled = false,
  style,
}) {
  const isOutline = variant === "outline";
  const isDanger = variant === "danger";

  const bg = isOutline ? "transparent" : isDanger ? theme.colors.danger : theme.colors.primary;
  const bd = isOutline ? theme.colors.border : "transparent";
  const tx = isOutline ? theme.colors.text : "#fff";

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        {
          height: 45,
          borderRadius: theme.radius.md,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: bg,
          borderWidth: 1,
          borderColor: bd,
          opacity: disabled ? 0.5 : pressed ? 0.9 : 1,
          direction:"rtl",
          paddingLeft:5,
          paddingRight:5
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator />
      ) : (
        <AppText bold style={{ color: tx, fontSize: 16 }}>
          {title}
        </AppText>
      )}
    </Pressable>
  );
}
