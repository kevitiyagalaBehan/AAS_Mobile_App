import React from "react";
import { StyleSheet, Text, TouchableOpacity } from "react-native";
import { createStackNavigator } from "@react-navigation/stack";
import { Ionicons } from "@expo/vector-icons";
import { RFPercentage } from "react-native-responsive-fontsize";
import AdviserJobsScreen from "../screens/AdviserJobsScreen";
import AdviserJobDetailScreen from "../screens/AdviserJobDetailScreen";
import { AdviserJobsStackParamList } from "./types";
import { useAuth } from "../context/AuthContext";
import { colors } from "../theme/colors";

const Stack = createStackNavigator<AdviserJobsStackParamList>();

// Jobs tab: the job list, and a job's detail and queries on top of it.
// With accountId it lists only that account's jobs.
function JobsStack({ accountId }: { accountId?: string }) {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="AdviserJobList"
        component={AdviserJobsScreen}
        initialParams={accountId ? { accountId } : undefined}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="AdviserJobDetail"
        component={AdviserJobDetailScreen}
        // "‹ Jobs" on the left, no title; the screen adds "View portfolio" on the right
        options={({ navigation }) => ({
          title: "",
          headerStyle: styles.header,
          headerLeft: () => (
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              hitSlop={10}
              style={styles.back}
              accessibilityRole="button"
              accessibilityLabel="Back to jobs"
            >
              <Ionicons name="chevron-back" size={22} color={colors.link} />
              <Text style={styles.backText}>Jobs</Text>
            </TouchableOpacity>
          ),
        })}
      />
    </Stack.Navigator>
  );
}

// The adviser's Jobs tab: every job in the practice
export default function AdviserJobsStackNavigator() {
  return <JobsStack />;
}

// The Jobs tab of a client account, for the client or an adviser viewing it. Keyed on the account so
// switching accounts in a Family Group starts again from that account's list.
export function ClientJobsStackNavigator() {
  const { userData } = useAuth();
  const accountId = userData?.accountId ?? "";
  return <JobsStack key={accountId} accountId={accountId} />;
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: "#eee",
    elevation: 0,
    shadowOpacity: 0,
    borderBottomWidth: 0,
  },
  back: {
    flexDirection: "row",
    alignItems: "center",
    marginLeft: 8,
  },
  backText: {
    fontSize: RFPercentage(2),
    fontWeight: "bold",
    color: colors.link,
  },
});
