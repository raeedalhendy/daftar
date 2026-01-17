import React from "react";
import { View, TextInput } from "react-native";
import AppText from "./AppText";
import { theme } from "../theme/theme";

export default function AppInput({
  label,
  value,
  onChangeText,
  placeholder,
  style,
  inputStyle,
  ...props
}) {
  return (
    <View style={[{ gap: 6 }, style]}>
      {!!label && <AppText style={{ color: theme.colors.muted }}>{label}</AppText>}

      <View
        style={{
          height: 52,
          borderRadius: theme.radius.md,
          backgroundColor: theme.colors.card,
          borderWidth: 1,
          borderColor: theme.colors.border,
          paddingHorizontal: 14,
          justifyContent: "center",
        }}
      >
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.muted}
          style={[
            {
              fontFamily: theme.font.regular,
              fontSize: 16,
              color: theme.colors.text,
              textAlign: "right",
            },
            inputStyle,
          ]}
          {...props}
        />
      </View>
    </View>
  );
}
