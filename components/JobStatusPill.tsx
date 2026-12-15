import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { RFPercentage } from "react-native-responsive-fontsize";
import { AdviserJob } from "../src/navigation/types";
import { statusColors } from "../src/utils/jobDisplay";

// The job's status label, e.g. "In progress", on adviser jobs. Nothing without a label.
export default function JobStatusPill({
  job,
}: {
  job: Pick<AdviserJob, "jobStatus" | "completedDate">;
}) {
  const label = job.jobStatus?.label;
  if (!label) return null;
  const c = statusColors(job);
  return (
    <View style={[styles.pill, { backgroundColor: c.bg }]}>
      <Text style={[styles.text, { color: c.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    alignSelf: "flex-start",
    maxWidth: "45%",
  },
  text: {
    fontSize: RFPercentage(1.5),
    fontWeight: "bold",
  },
});
