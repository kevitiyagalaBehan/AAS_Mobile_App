import React, { useCallback, useEffect, useLayoutEffect, useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  useWindowDimensions,
} from "react-native";
import { RFPercentage } from "react-native-responsive-fontsize";
import { StackScreenProps } from "@react-navigation/stack";
import { useAuth } from "../context/AuthContext";
import { useClientView } from "../../hooks/useClientView";
import { useRefreshTrigger } from "../../hooks/useRefreshTrigger";
import { getAdviserJobDetail } from "../utils/adviserApi";
import { AdviserJobDetail, AdviserJobsStackParamList } from "../navigation/types";
import {
  formatDay,
  formatQueryTime,
  jobTitle,
  OVERDUE_COLOR,
  progressPercent,
  statusColors,
} from "../utils/jobDisplay";
import { Card } from "../../components";
import { getInitials } from "../../components/UserAvatar";
import { colors } from "../theme/colors";

type Props = StackScreenProps<AdviserJobsStackParamList, "AdviserJobDetail">;

export default function AdviserJobDetailScreen({ route, navigation }: Props) {
  const { jobId } = route.params;
  const { userData } = useAuth();
  const authToken = userData?.authToken;
  const { openClient, viewingClient } = useClientView();
  const { width, height } = useWindowDimensions();
  const styles = getStyles(width, height);

  const [job, setJob] = useState<AdviserJobDetail | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    if (!authToken) return;
    const result = await getAdviserJobDetail(authToken, jobId);
    if (result) setJob(result);
    setError(!result);
  }, [authToken, jobId]);

  const { refreshing, onRefresh } = useRefreshTrigger(load);

  useEffect(() => {
    load();
  }, [load]);

  // "View portfolio" sits in the header, top right, on the adviser's own Jobs tab.
  // The adviser layout stays underneath the client view, so coming back lands on
  // this job again. Not shown from an account's Jobs tab, where the adviser or the
  // client is already in that account.
  const canViewPortfolio = userData?.userRole === "Adviser" && !viewingClient;
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () =>
        job && canViewPortfolio ? (
          <TouchableOpacity
            onPress={() =>
              openClient({
                accountId: job.accountId,
                accountName: job.accountName,
                accountType: job.accountType ?? "",
                clientNames: null,
              })
            }
            hitSlop={10}
            style={styles.headerAction}
            accessibilityRole="button"
            accessibilityLabel={`View portfolio for ${job.accountName}`}
          >
            <Text style={styles.headerActionText}>View portfolio</Text>
          </TouchableOpacity>
        ) : null,
    });
    // styles is left out: it's rebuilt every render and would set the options in a loop
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigation, job, openClient, canViewPortfolio]);

  if (!job) {
    return (
      <View style={[styles.container, styles.centerState]}>
        {error ? (
          <Text style={styles.mutedText}>Couldn't load this job.</Text>
        ) : (
          <ActivityIndicator color={colors.primary} />
        )}
      </View>
    );
  }

  const queries = job.queries ?? [];
  const progress = progressPercent(job);
  const status = statusColors(job);
  const details: { label: string; value: string; overdue?: boolean }[] = [
    { label: "Job no", value: job.jobNo || "-" },
    { label: "Job name", value: job.jobName || "-" },
    { label: "Account", value: job.accountName },
    ...(job.accountNo ? [{ label: "Account no", value: job.accountNo }] : []),
    ...(job.accountType ? [{ label: "Account type", value: job.accountType }] : []),
    ...(job.practiceName ? [{ label: "Practice", value: job.practiceName }] : []),
    { label: "Assigned to", value: job.assignedTo || "-" },
    ...(job.financialYear ? [{ label: "Financial year", value: job.financialYear.label }] : []),
    ...(job.jobStatus?.label ? [{ label: "Status", value: job.jobStatus.label }] : []),
    { label: "Start date", value: formatDay(job.startDate) },
    {
      label: "Due date",
      value: `${formatDay(job.dueDate)}${job.isOverdue ? " · Outstanding" : ""}`,
      overdue: job.isOverdue,
    },
    ...(job.completedDate
      ? [{ label: "Completed", value: formatDay(job.completedDate) }]
      : []),
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.summaryCard}>
        <Text style={styles.summaryTask} numberOfLines={1}>
          {jobTitle(job)}
        </Text>
        <Text style={styles.summaryAccount}>{job.accountName}</Text>
        <View style={styles.chips}>
          {!!job.jobStatus?.label && (
            <View style={[styles.chip, { backgroundColor: status.bg }]}>
              <Text style={[styles.chipText, { color: status.fg }]}>{job.jobStatus.label}</Text>
            </View>
          )}
          {job.completedDate ? (
            <View style={[styles.chip, styles.dueChip]}>
              <Text style={[styles.chipText, styles.dueChipText]}>
                Completed {formatDay(job.completedDate)}
              </Text>
            </View>
          ) : (
            !!job.dueDate && (
              <View style={[styles.chip, job.isOverdue ? styles.overdueChip : styles.dueChip]}>
                <Text
                  style={[styles.chipText, job.isOverdue ? styles.overdueChipText : styles.dueChipText]}
                >
                  {job.isOverdue ? "Outstanding" : "Due"} {formatDay(job.dueDate)}
                </Text>
              </View>
            )
          )}
        </View>
        {progress != null && (
          <View
            style={styles.progress}
            accessible
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: 100, now: progress }}
          >
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${progress}%` }]} />
            </View>
            <Text style={styles.progressText}>{progress}%</Text>
          </View>
        )}
      </View>

      <Card>
        <Text style={styles.cardTitle}>Job details</Text>
        {details.map((d, i) => (
          <View key={d.label} style={[styles.detailRow, i > 0 && styles.rowBorder]}>
            <Text style={styles.label}>{d.label}</Text>
            <Text style={[styles.detailValue, d.overdue && styles.overdue]}>{d.value}</Text>
          </View>
        ))}
        {!!job.jobDescription && (
          <View style={[styles.description, styles.rowBorder]}>
            <Text style={styles.label}>Job description</Text>
            <Text style={styles.body}>{job.jobDescription}</Text>
          </View>
        )}
      </Card>

      <Card>
        <Text style={styles.cardTitle}>
          Queries{queries.length > 0 ? ` (${queries.length})` : ""}
        </Text>
        {queries.length === 0 ? (
          <Text style={styles.mutedText}>No queries on this job.</Text>
        ) : (
          queries.map((q) => {
            const name = q.isMine ? "You" : q.author || "AAS";
            return (
              <View key={q.queryId} style={styles.comment}>
                <View style={[styles.avatar, q.isMine && styles.avatarMine]}>
                  <Text style={styles.avatarText}>
                    {getInitials(q.isMine ? userData?.firstName || "You" : name) || "?"}
                  </Text>
                </View>
                <View style={[styles.bubble, q.isMine && styles.bubbleMine]}>
                  <View style={styles.queryHead}>
                    <Text style={styles.commentHead}>
                      <Text style={styles.commentAuthor}>{name}</Text>
                      <Text style={styles.commentTime}> · {formatQueryTime(q.createdAt)}</Text>
                    </Text>
                    {!!q.status && (
                      <View style={styles.queryStatus}>
                        <Text style={styles.queryStatusText}>{q.status}</Text>
                      </View>
                    )}
                  </View>
                  {!!q.subject && <Text style={styles.querySubject}>{q.subject}</Text>}
                  {!!q.query && <Text style={styles.body}>{q.query}</Text>}
                </View>
              </View>
            );
          })
        )}
      </Card>
    </ScrollView>
  );
}

const getStyles = (width: number, height: number) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: "#eee",
    },
    centerState: {
      justifyContent: "center",
      alignItems: "center",
    },
    content: {
      paddingHorizontal: width * 0.03,
      paddingBottom: height * 0.02,
    },
    headerAction: {
      marginRight: 16,
    },
    headerActionText: {
      fontSize: RFPercentage(2),
      fontWeight: "bold",
      color: colors.link,
    },
    summaryCard: {
      backgroundColor: colors.primary,
      borderRadius: 18,
      paddingHorizontal: width * 0.045,
      paddingVertical: height * 0.02,
      marginTop: height * 0.005,
    },
    summaryTask: {
      fontSize: RFPercentage(1.7),
      color: "#C9D3E6",
    },
    summaryAccount: {
      fontSize: RFPercentage(2.8),
      fontWeight: "bold",
      color: "#fff",
      marginTop: 2,
    },
    chips: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      marginTop: 12,
    },
    chip: {
      borderRadius: 8,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    chipText: {
      fontSize: RFPercentage(1.7),
      fontWeight: "bold",
    },
    dueChip: {
      backgroundColor: "rgba(255, 255, 255, 0.14)",
    },
    dueChipText: {
      color: "#fff",
    },
    overdueChip: {
      backgroundColor: "#FDEBE1",
    },
    overdueChipText: {
      color: OVERDUE_COLOR,
    },
    progress: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      marginTop: 14,
    },
    progressTrack: {
      flex: 1,
      height: 6,
      borderRadius: 3,
      backgroundColor: "rgba(255, 255, 255, 0.2)",
      overflow: "hidden",
    },
    progressFill: {
      height: "100%",
      borderRadius: 3,
      backgroundColor: "#fff",
    },
    progressText: {
      fontSize: RFPercentage(1.7),
      fontWeight: "bold",
      color: "#fff",
    },
    cardTitle: {
      fontSize: RFPercentage(2.4),
      fontWeight: "bold",
      color: colors.primary,
      marginBottom: 6,
    },
    detailRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 12,
      paddingVertical: 10,
    },
    rowBorder: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: "#E5E7EB",
    },
    label: {
      fontSize: RFPercentage(1.8),
      color: "#6B7280",
    },
    detailValue: {
      flexShrink: 1,
      textAlign: "right",
      fontSize: RFPercentage(1.85),
      fontWeight: "bold",
      color: colors.primary,
    },
    overdue: {
      color: OVERDUE_COLOR,
    },
    description: {
      paddingTop: 10,
      gap: 4,
    },
    body: {
      fontSize: RFPercentage(1.9),
      color: "#1F2937",
      lineHeight: RFPercentage(2.8),
    },
    comment: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 10,
      marginTop: 10,
    },
    avatar: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: "#3F4E66",
      justifyContent: "center",
      alignItems: "center",
    },
    avatarMine: {
      backgroundColor: colors.primary,
    },
    avatarText: {
      fontSize: RFPercentage(1.6),
      fontWeight: "bold",
      color: "#fff",
    },
    bubble: {
      flex: 1,
      backgroundColor: "#F1F3F6",
      borderRadius: 12,
      padding: 10,
      gap: 4,
    },
    bubbleMine: {
      backgroundColor: colors.primarySoft,
    },
    commentHead: {
      fontSize: RFPercentage(1.75),
    },
    commentAuthor: {
      fontWeight: "bold",
      color: colors.primary,
    },
    commentTime: {
      color: "#6B7280",
    },
    queryHead: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    queryStatus: {
      borderRadius: 8,
      paddingHorizontal: 8,
      paddingVertical: 2,
      backgroundColor: "#fff",
    },
    queryStatusText: {
      fontSize: RFPercentage(1.5),
      fontWeight: "bold",
      color: "#3B4A66",
    },
    querySubject: {
      fontSize: RFPercentage(1.9),
      fontWeight: "bold",
      color: colors.primary,
    },
    mutedText: {
      fontSize: RFPercentage(1.9),
      color: "#6B7280",
    },
  });
