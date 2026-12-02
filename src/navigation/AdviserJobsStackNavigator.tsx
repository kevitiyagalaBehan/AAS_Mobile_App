import React from "react";
import { StyleSheet, Text, TouchableOpacity } from "react-native";
import { createStackNavigator } from "@react-navigation/stack";
import { Ionicons } from "@expo/vector-icons";
import { RFPercentage } from "react-native-responsive-fontsize";
import AdviserJobsScreen from "../screens/AdviserJobsScreen";
import AdviserJobDetailScreen from "../screens/AdviserJobDetailScreen";
import { AdviserJobsStackParamList } from "./types";
import { colors } from "../theme/colors";

const Stack = createStackNavigator<AdviserJobsStackParamList>();

// Jobs tab: the job list, and a job's detail and comments on top of it
export default function AdviserJobsStackNavigator() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="AdviserJobList"
        component={AdviserJobsScreen}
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
