import React, { useCallback, useMemo, useRef, useState } from "react";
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
import { getAdviserAccountJobs, getAdviserJobs } from "../utils/adviserApi";
import {
  AdviserFinancialYear,
  AdviserJob,
  AdviserJobList,
  AdviserJobsStackParamList,
} from "../navigation/types";
import {
  formatDay,
  jobTitle,
  OVERDUE_COLOR,
  queryCountText,
  sortJobs,
} from "../utils/jobDisplay";
import { recentFinancialYears } from "../utils/financialYear";
import JobStatusPill from "../../components/JobStatusPill";
import { ScreenTitle } from "../../components";
import { colors } from "../theme/colors";

type Props = StackScreenProps<AdviserJobsStackParamList, "AdviserJobList">;

// The financial years the jobs belong to, from the All list
const yearsIn = (jobs: AdviserJob[]) => {
  const byId = new Map<number, AdviserFinancialYear>();
  jobs.forEach((j) => j.financialYear && byId.set(j.financialYear.id, j.financialYear));
  return recentFinancialYears([...byId.values()]);
};

// Jobs still to finish: at the Outstanding stage (OS, going by the status label the
// server sends) or at any other stage without a completed date
const isOutstanding = (job: AdviserJob) =>
  job.jobStatus?.label?.trim().toLowerCase() === "outstanding" || !job.completedDate;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

// The practice's jobs on the adviser's Jobs tab, or one account's jobs (route
// accountId) on the Jobs tab of an account the adviser has opened
export default function AdviserJobsScreen({ navigation, route }: Props) {
  const accountId = route.params?.accountId ?? null;
  const { userData } = useAuth();
  const authToken = userData?.authToken;
  const { width, height } = useWindowDimensions();
  const styles = getStyles(width, height);

  const [data, setData] = useState<AdviserJobList | null>(null);
  const [error, setError] = useState(false);
  // null lists every year
  const [financialYearId, setFinancialYearId] = useState<number | null>(null);
  const [years, setYears] = useState<AdviserFinancialYear[]>([]);
  const [outstandingOnly, setOutstandingOnly] = useState(false);
  const [loadingYear, setLoadingYear] = useState(false);
  // Drops a slower answer for a year that is no longer selected
  const latestRequest = useRef(0);

  const load = useCallback(async () => {
    if (!authToken) return;
    const request = ++latestRequest.current;
    const result = accountId
      ? await getAdviserAccountJobs(authToken, accountId, financialYearId)
      : await getAdviserJobs(authToken, financialYearId);
    if (request !== latestRequest.current) return;
    setLoadingYear(false);
    if (result) {
      setData(result);
      if (financialYearId == null) setYears(yearsIn(result.items ?? []));
    }
    setError(!result);
  }, [authToken, accountId, financialYearId]);

  const selectYear = (id: number | null) => {
    if (id === financialYearId) return;
    setLoadingYear(true);
    setFinancialYearId(id);
  };

  const { refreshing, onRefresh } = useRefreshTrigger(load);

  // Also runs on the way back from a job, and again when the year changes
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const jobs = useMemo(() => sortJobs(data?.items ?? []), [data]);
  const outstandingCount = jobs.filter(isOutstanding).length;
  const shown = outstandingOnly ? jobs.filter(isOutstanding) : jobs;
  const yearLabel =
    financialYearId == null
      ? null
      : (years.find((y) => y.id === financialYearId) ?? data?.financialYear)?.label ?? null;

  const renderJob = ({ item }: { item: AdviserJob }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate("AdviserJobDetail", { jobId: item.jobId })}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={[
        jobTitle(item),
        item.accountName,
        item.jobStatus?.label,
        item.isOverdue ? "outstanding" : null,
      ]
        .filter(Boolean)
        .join(", ")}
    >
      <View style={styles.cardTop}>
        <View style={styles.cardTitle}>
          {/* For one account, the job name leads instead of the same account name on every card */}
          <Text style={styles.taskLine} numberOfLines={1}>
            {accountId ? item.jobNo : jobTitle(item)}
          </Text>
          <Text style={styles.accountName} numberOfLines={2}>
            {accountId ? item.jobName || item.jobNo : item.accountName}
          </Text>
        </View>
        <JobStatusPill job={item} />
      </View>

      <View style={styles.columns}>
        <View style={styles.column}>
          <Text style={styles.label}>Start</Text>
          <Text style={styles.value}>{formatDay(item.startDate)}</Text>
        </View>
        {item.completedDate ? (
          <View style={styles.column}>
            <Text style={styles.label}>Completed</Text>
            <Text style={styles.value}>{formatDay(item.completedDate)}</Text>
          </View>
        ) : (
          <View style={styles.column}>
            <Text style={styles.label}>Due</Text>
            <Text style={[styles.value, item.isOverdue && styles.overdue]}>
              {formatDay(item.dueDate)}
            </Text>
            {item.isOverdue && <Text style={styles.overdueNote}>Outstanding</Text>}
          </View>
        )}
        <View style={styles.column}>
          <Text style={styles.label}>Assigned to</Text>
          <Text style={styles.value} numberOfLines={1}>
            {item.assignedTo || "-"}
          </Text>
        </View>
      </View>

      {(item.openQueryCount > 0 || item.closedQueryCount > 0) && (
        <View style={styles.footer}>
          {item.openQueryCount > 0 ? (
            <View style={styles.queryPill}>
              <Ionicons name="chatbubbles" size={14} color={colors.link} />
              <Text style={styles.queryPillText}>
                {queryCountText(item.openQueryCount)} open
              </Text>
            </View>
          ) : (
            <Text style={styles.closedQueries}>
              {queryCountText(item.closedQueryCount)} closed
            </Text>
          )}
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
        : `No ${outstandingOnly ? "outstanding " : ""}jobs${yearLabel ? ` for ${yearLabel}` : ""}.`}
    </Text>
  );

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <View style={styles.top}>
        {accountId ? (
          <View style={styles.accountTitle}>
            <ScreenTitle title="Jobs" />
          </View>
        ) : (
          <Text style={styles.title}>AAS Jobs</Text>
        )}
        {data && (
          <Text style={styles.summary} numberOfLines={1}>
            {plural(data.count ?? jobs.length, "job")}
            {yearLabel ? ` in ${yearLabel}` : ""}
            {!accountId && data.practiceName ? ` for ${data.practiceName}` : ""}
          </Text>
        )}
        <View style={styles.filterRow}>
          {[{ id: null, label: "All" }, ...years].map((fy) => {
            const selected = fy.id === financialYearId;
            return (
              <TouchableOpacity
                key={fy.id ?? "all"}
                style={[styles.chip, selected && styles.chipSelected]}
                onPress={() => selectYear(fy.id)}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityState={{ selected }}
              >
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                  {fy.label}
                </Text>
              </TouchableOpacity>
            );
          })}
          <View style={styles.filterDivider} />
          <TouchableOpacity
            style={[styles.chip, outstandingOnly && styles.overdueChipSelected]}
            onPress={() => setOutstandingOnly((v) => !v)}
            activeOpacity={0.7}
            accessibilityRole="switch"
            accessibilityState={{ checked: outstandingOnly }}
            accessibilityLabel={`Outstanding only, ${outstandingCount}`}
          >
            <Text style={[styles.chipText, outstandingOnly && styles.chipTextSelected]}>
              Outstanding{data ? ` (${outstandingCount})` : ""}
            </Text>
          </TouchableOpacity>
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
        style={loadingYear && styles.dimmed}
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
    // ScreenTitle has its own side padding
    accountTitle: {
      marginHorizontal: -width * 0.03,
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
    filterDivider: {
      width: StyleSheet.hairlineWidth,
      alignSelf: "stretch",
      backgroundColor: "#C4CAD4",
      marginHorizontal: 2,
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
    overdueChipSelected: {
      backgroundColor: OVERDUE_COLOR,
      borderColor: OVERDUE_COLOR,
    },
    dimmed: {
      opacity: 0.5,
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
    queryPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: "#E8F0FC",
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    queryPillText: {
      fontSize: RFPercentage(1.65),
      fontWeight: "bold",
      color: colors.link,
    },
    closedQueries: {
      fontSize: RFPercentage(1.65),
      color: "#6B7280",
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
