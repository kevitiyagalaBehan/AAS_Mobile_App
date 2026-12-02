import React, { useCallback, useMemo, useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { RFPercentage } from "react-native-responsive-fontsize";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { StackScreenProps } from "@react-navigation/stack";
import { useAuth } from "../context/AuthContext";
import { useRefreshTrigger } from "../../hooks/useRefreshTrigger";
import { getAdviserJobs } from "../utils/adviserApi";
import {
  AdviserJob,
  AdviserJobList,
  AdviserJobsStackParamList,
  JobPriority,
} from "../navigation/types";
import { formatDay, OVERDUE_COLOR, PRIORITIES, sortJobs } from "../utils/jobDisplay";
import JobPriorityPill from "../../components/JobPriorityPill";
import { colors } from "../theme/colors";

type Props = StackScreenProps<AdviserJobsStackParamList, "AdviserJobList">;
type Filter = "All" | JobPriority;

const FILTERS: Filter[] = ["All", ...PRIORITIES];

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default function AdviserJobsScreen({ navigation }: Props) {
  const { userData } = useAuth();
  const authToken = userData?.authToken;
  const { width, height } = useWindowDimensions();
  const styles = getStyles(width, height);

  const [data, setData] = useState<AdviserJobList | null>(null);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState<Filter>("All");

  const load = useCallback(async () => {
    if (!authToken) return;
    const result = await getAdviserJobs(authToken);
    if (result) setData(result);
    setError(!result);
  }, [authToken]);

  const { refreshing, onRefresh } = useRefreshTrigger(load);

  // Also runs on the way back from a job, so comment counts stay current
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const jobs = useMemo(() => sortJobs(data?.items ?? []), [data]);
  const shown = filter === "All" ? jobs : jobs.filter((j) => j.priority === filter);

  const renderJob = ({ item }: { item: AdviserJob }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate("AdviserJobDetail", { jobId: item.jobId })}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={`${item.taskNo} ${item.taskName}, ${item.accountName}, ${item.priority} priority${
        item.isOverdue ? ", overdue" : ""
      }`}
    >
      <View style={styles.cardTop}>
        <View style={styles.cardTitle}>
          <Text style={styles.taskLine} numberOfLines={1}>
            {item.taskNo} · {item.taskName}
          </Text>
          <Text style={styles.accountName} numberOfLines={2}>
            {item.accountName}
          </Text>
        </View>
        <JobPriorityPill priority={item.priority} />
      </View>

      <View style={styles.columns}>
        <View style={styles.column}>
          <Text style={styles.label}>Start</Text>
          <Text style={styles.value}>{formatDay(item.startDate)}</Text>
        </View>
        <View style={styles.column}>
          <Text style={styles.label}>Due</Text>
          <Text style={[styles.value, item.isOverdue && styles.overdue]}>
            {formatDay(item.dueDate)}
          </Text>
          {item.isOverdue && <Text style={styles.overdueNote}>Overdue</Text>}
        </View>
        <View style={styles.column}>
          <Text style={styles.label}>Assigned to</Text>
          <Text style={styles.value} numberOfLines={1}>
            {item.assignedTo?.name ?? "-"}
          </Text>
        </View>
      </View>

      {!!item.commentCount && (
        <View style={styles.footer}>
          <View style={styles.commentPill}>
            <Ionicons name="chatbubbles" size={14} color={colors.link} />
            <Text style={styles.commentPillText}>{plural(item.commentCount, "comment")}</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
        </View>
      )}
    </TouchableOpacity>
  );

  const emptyState = !data && !error ? (
    <ActivityIndicator style={styles.placeholder} color={colors.primary} />
  ) : (
    <Text style={[styles.placeholder, styles.placeholderText]}>
      {error && !data
        ? "Couldn't load jobs."
        : filter === "All"
          ? "No open jobs."
          : `No ${filter.toLowerCase()} priority jobs.`}
    </Text>
  );

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <View style={styles.top}>
        <Text style={styles.title}>AAS jobs</Text>
        {data && (
          <Text style={styles.summary} numberOfLines={1}>
            {plural(data.openCount, "open task")}
            {data.practiceName ? ` for ${data.practiceName}` : ""}
          </Text>
        )}
        <View style={styles.filterRow}>
          <Text style={styles.filterLabel}>Priority</Text>
          {FILTERS.map((f) => {
            const selected = f === filter;
            return (
              <TouchableOpacity
                key={f}
                style={[styles.chip, selected && styles.chipSelected]}
                onPress={() => setFilter(f)}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`${f} priority`}
              >
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{f}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <FlatList
        data={shown}
        keyExtractor={(item) => item.jobId}
        renderItem={renderJob}
        ListEmptyComponent={emptyState}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const getStyles = (width: number, height: number) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: "#eee",
    },
    top: {
      paddingHorizontal: width * 0.03,
      paddingBottom: height * 0.012,
    },
    title: {
      fontSize: RFPercentage(3.6),
      fontWeight: "bold",
      color: colors.primary,
      marginTop: height * 0.02,
    },
    summary: {
      fontSize: RFPercentage(1.8),
      color: "#6B7280",
      marginTop: 2,
    },
    filterRow: {
      flexDirection: "row",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 8,
      marginTop: height * 0.015,
    },
    filterLabel: {
      fontSize: RFPercentage(1.8),
      fontWeight: "bold",
      color: "#6B7280",
      marginRight: 2,
    },
    chip: {
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 20,
      backgroundColor: "#fff",
      borderWidth: 1,
      borderColor: "#D9DEE7",
    },
    chipSelected: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    chipText: {
      fontSize: RFPercentage(1.8),
      fontWeight: "bold",
      color: colors.primary,
    },
    chipTextSelected: {
      color: "#fff",
    },
    listContent: {
      flexGrow: 1,
      paddingHorizontal: width * 0.03,
      paddingBottom: height * 0.02,
    },
    separator: {
      height: 10,
    },
    card: {
      backgroundColor: "#fff",
      borderRadius: 14,
      borderWidth: 1,
      borderColor: "#E5E7EB",
      padding: 14,
    },
    cardTop: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 8,
      paddingBottom: 10,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: "#E5E7EB",
    },
    cardTitle: {
      flex: 1,
    },
    taskLine: {
      fontSize: RFPercentage(1.6),
      fontWeight: "600",
      color: "#6B7280",
    },
    accountName: {
      fontSize: RFPercentage(2.1),
      fontWeight: "bold",
      color: colors.primary,
      marginTop: 2,
    },
    columns: {
      flexDirection: "row",
      gap: 8,
      marginTop: 10,
    },
    column: {
      flex: 1,
    },
    label: {
      fontSize: RFPercentage(1.55),
      color: "#6B7280",
    },
    value: {
      fontSize: RFPercentage(1.85),
      fontWeight: "bold",
      color: colors.primary,
      marginTop: 2,
    },
    overdue: {
      color: OVERDUE_COLOR,
    },
    overdueNote: {
      fontSize: RFPercentage(1.5),
      fontWeight: "bold",
      color: OVERDUE_COLOR,
    },
    footer: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: 12,
    },
    commentPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: "#E8F0FC",
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    commentPillText: {
      fontSize: RFPercentage(1.65),
      fontWeight: "bold",
      color: colors.link,
    },
    placeholder: {
      marginTop: height * 0.08,
    },
    placeholderText: {
      textAlign: "center",
      fontSize: RFPercentage(1.9),
      color: "#6B7280",
    },
  });
