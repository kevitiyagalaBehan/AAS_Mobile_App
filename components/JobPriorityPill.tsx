import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { RFPercentage } from "react-native-responsive-fontsize";
import { JobPriority } from "../src/navigation/types";
import { PRIORITY_COLORS } from "../src/utils/jobDisplay";

// "High" / "Medium" / "Low" badge on adviser jobs
export default function JobPriorityPill({ priority }: { priority: JobPriority }) {
  const c = PRIORITY_COLORS[priority] ?? PRIORITY_COLORS.Low;
  return (
    <View style={[styles.pill, { backgroundColor: c.bg }]}>
      <Text style={[styles.text, { color: c.fg }]}>{priority}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    alignSelf: "flex-start",
  },
  text: {
    fontSize: RFPercentage(1.5),
    fontWeight: "bold",
  },
});
