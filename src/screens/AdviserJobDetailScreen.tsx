import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Alert,
  useWindowDimensions,
} from "react-native";
import { RFPercentage } from "react-native-responsive-fontsize";
import { useHeaderHeight } from "@react-navigation/elements";
import { StackScreenProps } from "@react-navigation/stack";
import { useAuth } from "../context/AuthContext";
import { useClientView } from "../../hooks/useClientView";
import { addAdviserJobComment, getAdviserJobDetail } from "../utils/adviserApi";
import { AdviserJobDetail, AdviserJobsStackParamList } from "../navigation/types";
import {
  formatCommentTime,
  formatDay,
  OVERDUE_COLOR,
  PRIORITY_COLORS,
} from "../utils/jobDisplay";
import { Card, MessageComposer } from "../../components";
import { getInitials } from "../../components/UserAvatar";
import { colors } from "../theme/colors";

type Props = StackScreenProps<AdviserJobsStackParamList, "AdviserJobDetail">;

export default function AdviserJobDetailScreen({ route, navigation }: Props) {
  const { jobId } = route.params;
  const { userData } = useAuth();
  const authToken = userData?.authToken;
  const { openClient } = useClientView();
  const { width, height } = useWindowDimensions();
  const styles = getStyles(width, height);
  const headerHeight = useHeaderHeight();
  const scrollRef = useRef<ScrollView>(null);

  const [job, setJob] = useState<AdviserJobDetail | null>(null);
  const [error, setError] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    if (!authToken) return;
    const result = await getAdviserJobDetail(authToken, jobId);
    if (result) setJob(result);
    setError(!result);
  }, [authToken, jobId]);

  useEffect(() => {
    load();
  }, [load]);

  // "View portfolio" sits in the header, top right. The adviser layout stays
  // underneath the client view, so coming back lands on this job again.
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () =>
        job ? (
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
  }, [navigation, job, openClient]);

  const send = async () => {
    const body = text.trim();
    if (!body || !authToken || sending) return;
    setSending(true);
    const comment = await addAdviserJobComment(authToken, jobId, body);
    setSending(false);
    if (!comment) {
      Alert.alert("Comment not sent", "Please check your connection and try again.");
      return;
    }
    setText("");
    setJob((prev) => (prev ? { ...prev, comments: [...(prev.comments ?? []), comment] } : prev));
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  };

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

  const comments = job.comments ?? [];
  const priorityColors = PRIORITY_COLORS[job.priority] ?? PRIORITY_COLORS.Low;
  const details: { label: string; value: string; overdue?: boolean }[] = [
    { label: "Task no", value: job.taskNo },
    { label: "Task name", value: job.taskName },
    { label: "Account", value: job.accountName },
    ...(job.practiceName ? [{ label: "Practice", value: job.practiceName }] : []),
    {
      label: "Assigned to",
      value: job.assignedTo
        ? [job.assignedTo.name, job.assignedTo.organisation].filter(Boolean).join(", ")
        : "-",
    },
    { label: "Start date", value: formatDay(job.startDate) },
    {
      label: "Due date",
      value: `${formatDay(job.dueDate)}${job.isOverdue ? " · Overdue" : ""}`,
      overdue: job.isOverdue,
    },
    { label: "Priority", value: job.priority },
  ];

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior="padding"
      keyboardVerticalOffset={headerHeight}
    >
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTask} numberOfLines={1}>
            {job.taskNo} · {job.taskName}
          </Text>
          <Text style={styles.summaryAccount}>{job.accountName}</Text>
          <View style={styles.chips}>
            <View style={[styles.chip, { backgroundColor: priorityColors.bg }]}>
              <Text style={[styles.chipText, { color: priorityColors.fg }]}>
                {job.priority} priority
              </Text>
            </View>
            {job.dueDate && (
              <View style={[styles.chip, job.isOverdue ? styles.overdueChip : styles.dueChip]}>
                <Text
                  style={[styles.chipText, job.isOverdue ? styles.overdueChipText : styles.dueChipText]}
                >
                  {job.isOverdue ? "Overdue" : "Due"} {formatDay(job.dueDate)}
                </Text>
              </View>
            )}
          </View>
        </View>

        <Card>
          <Text style={styles.cardTitle}>Task details</Text>
          {details.map((d, i) => (
            <View key={d.label} style={[styles.detailRow, i > 0 && styles.rowBorder]}>
              <Text style={styles.label}>{d.label}</Text>
              <Text style={[styles.detailValue, d.overdue && styles.overdue]}>{d.value}</Text>
            </View>
          ))}
          {!!job.description && (
            <View style={[styles.description, styles.rowBorder]}>
              <Text style={styles.label}>Job description</Text>
              <Text style={styles.body}>{job.description}</Text>
            </View>
          )}
        </Card>

        <Card>
          <Text style={styles.cardTitle}>
            Comments{comments.length > 0 ? ` (${comments.length})` : ""}
          </Text>
          {comments.length === 0 ? (
            <Text style={styles.mutedText}>No comments yet.</Text>
          ) : (
            comments.map((c) => {
              const name = c.isMine ? "You" : c.author.name;
              return (
                <View key={c.commentId} style={styles.comment}>
                  <View style={[styles.avatar, c.isMine && styles.avatarMine]}>
                    <Text style={styles.avatarText}>
                      {getInitials(c.isMine ? userData?.firstName || "You" : c.author.name)}
                    </Text>
                  </View>
                  <View style={[styles.bubble, c.isMine && styles.bubbleMine]}>
                    <Text style={styles.commentHead}>
                      <Text style={styles.commentAuthor}>{name}</Text>
                      <Text style={styles.commentTime}> · {formatCommentTime(c.createdAt)}</Text>
                    </Text>
                    <Text style={styles.body}>{c.text}</Text>
                  </View>
                </View>
              );
            })
          )}
        </Card>
      </ScrollView>

      <MessageComposer
        value={text}
        onChangeText={setText}
        onSend={send}
        disabled={sending}
        placeholder="Add a comment"
      />
    </KeyboardAvoidingView>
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
    mutedText: {
      fontSize: RFPercentage(1.9),
      color: "#6B7280",
    },
  });
