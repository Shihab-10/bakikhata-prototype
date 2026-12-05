import React from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  StyleSheet,
  ViewStyle,
  TextStyle,
} from "react-native";
import { R } from "@/constants/theme";
import { useTheme } from "@/theme/ThemeContext";

export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        s.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.line,
          shadowColor: colors.shadow,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Label({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: TextStyle;
}) {
  const { colors } = useTheme();
  return <Text style={[s.label, { color: colors.ink }, style]}>{children}</Text>;
}

export function Button({
  title,
  onPress,
  variant = "primary",
  disabled = false,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: "primary" | "danger" | "soft" | "outline";
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const { colors } = useTheme();
  const bg =
    variant === "primary"
      ? colors.greenStrong
      : variant === "danger"
        ? colors.redStrong
        : variant === "soft"
          ? colors.surface3
          : colors.surface;
  const color =
    variant === "soft" || variant === "outline" ? colors.ink : colors.white;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        s.button,
        {
          backgroundColor: bg,
          borderColor: variant === "outline" ? colors.line : bg,
          opacity: disabled ? 0.5 : pressed ? 0.88 : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
        style,
      ]}
    >
      <Text style={[s.buttonText, { color }]}>{title}</Text>
    </Pressable>
  );
}

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = "default",
  multiline = false,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: "default" | "numeric" | "phone-pad";
  multiline?: boolean;
}) {
  const { colors } = useTheme();

  return (
    <View style={{ gap: 7 }}>
      <Text style={[s.fieldLabel, { color: colors.ink }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        keyboardType={keyboardType}
        multiline={multiline}
        style={[
          s.input,
          {
            backgroundColor: colors.surface,
            borderColor: colors.line,
            color: colors.ink,
          },
          multiline && { minHeight: 84, textAlignVertical: "top" },
        ]}
      />
    </View>
  );
}

export function Pill({
  text,
  tone = "green",
}: {
  text: string;
  tone?: "green" | "red" | "amber" | "neutral";
}) {
  const { colors } = useTheme();
  const color =
    tone === "green"
      ? colors.green
      : tone === "red"
        ? colors.red
        : tone === "amber"
          ? colors.amber
          : colors.muted;
  const bg =
    tone === "green"
      ? colors.greenSoft
      : tone === "red"
        ? colors.redSoft
        : tone === "amber"
          ? colors.amberSoft
          : colors.surface3;

  return (
    <View style={[s.pill, { backgroundColor: bg }]}>
      <Text style={{ color, fontSize: 12, fontWeight: "700" }}>{text}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    borderRadius: R.lg,
    borderWidth: 1,
    padding: 16,
    gap: 10,
    shadowOpacity: 0.035,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  label: { fontSize: 14, fontWeight: "700" },
  button: {
    minHeight: 54,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    borderWidth: 1,
  },
  buttonText: { fontSize: 16, fontWeight: "800" },
  fieldLabel: { fontSize: 14, fontWeight: "700" },
  input: {
    minHeight: 54,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    fontSize: 16,
  },
  pill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    alignSelf: "flex-start",
  },
});
