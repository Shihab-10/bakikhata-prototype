import React from "react";
import { Image, StyleSheet, View } from "react-native";
import type { ImageSourcePropType } from "react-native";

type AvatarIdentity = {
  id: string;
  name: string;
  alias?: string | null;
};

const AVATARS: ImageSourcePropType[] = [
  require("../../assets/customer-avatars/avatar-01.png"),
  require("../../assets/customer-avatars/avatar-02.png"),
  require("../../assets/customer-avatars/avatar-03.png"),
  require("../../assets/customer-avatars/avatar-04.png"),
  require("../../assets/customer-avatars/avatar-05.png"),
  require("../../assets/customer-avatars/avatar-06.png"),
  require("../../assets/customer-avatars/avatar-07.png"),
  require("../../assets/customer-avatars/avatar-08.png"),
  require("../../assets/customer-avatars/avatar-09.png"),
  require("../../assets/customer-avatars/avatar-10.png"),
  require("../../assets/customer-avatars/avatar-11.png"),
  require("../../assets/customer-avatars/avatar-12.png"),
];

function hashIdentity(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Assigns a distinct, repeatable illustration to each customer in the current
 * shop. Sorting by immutable customer ID makes the mapping independent of the
 * order in which a screen renders its rows.
 */
export function buildCustomerAvatarMap(
  customers: AvatarIdentity[]
): Map<string, number> {
  const result = new Map<string, number>();
  const used = new Set<number>();
  const ordered = [...customers].sort((a, b) => a.id.localeCompare(b.id));

  for (const customer of ordered) {
    const identity = `${customer.id}|${customer.name}|${customer.alias ?? ""}`;
    let index = hashIdentity(identity) % AVATARS.length;

    if (used.size < AVATARS.length) {
      while (used.has(index)) index = (index + 1) % AVATARS.length;
      used.add(index);
    }

    result.set(customer.id, index);
  }

  return result;
}

export function CustomerAvatar({
  customerId,
  index,
  size = 48,
  borderColor = "#FFFFFF",
}: {
  customerId: string;
  index?: number;
  size?: number;
  borderColor?: string;
}) {
  const resolvedIndex =
    typeof index === "number"
      ? ((index % AVATARS.length) + AVATARS.length) % AVATARS.length
      : hashIdentity(customerId) % AVATARS.length;

  return (
    <View
      style={[
        styles.frame,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderColor,
        },
      ]}
    >
      <Image
        source={AVATARS[resolvedIndex]}
        resizeMode="cover"
        accessibilityLabel="Customer cartoon profile"
        style={{ width: size - 4, height: size - 4, borderRadius: (size - 4) / 2 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    overflow: "hidden",
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F2F7F3",
  },
});
