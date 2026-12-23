import React, { useEffect, useState } from "react";
import {
  DrawerContentScrollView,
  useDrawerStatus,
} from "@react-navigation/drawer";
import { Text, View, TouchableOpacity, Alert, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { RFPercentage } from "react-native-responsive-fontsize";
import Ionicons from "@expo/vector-icons/Ionicons";
import { getInitials } from "../../components/UserAvatar";
import { useAuth } from "../context/AuthContext";
import { useClientView } from "../../hooks/useClientView";
import { handleLogout } from "../utils/logout";
import { getLinkedUsers, revokePin, requestPasswordReset } from "../utils/pimsApi";
import { getAdviserAccountJobs } from "../utils/adviserApi";
import {
  clearPinRegistration,
  getPinRegistration,
  hasPinRegistration,
} from "../utils/pinStorage";
import {
  isBiometricAvailable,
  isBiometricEnabled,
} from "../utils/biometricStorage";
import {
  disableBiometricLogin,
  enableBiometricLogin,
} from "../utils/loginMethods";
import { navigationRef } from "./RootNavigation";
import { DrawerMenuItem } from "./types";
import { colors } from "../theme/colors";
import { OVERDUE_COLOR } from "../utils/jobDisplay";

type Badge = { count: number; tone: "info" | "alert" };

export default function CustomDrawerContent(props: any) {
  const {
    userData,
    setCurrentUserName,
    currentUserName,
    currentAccountName,
    resetAuthState,
  } = useAuth();
  const { viewingClient, exitClient } = useClientView();
  const { navigation, state } = props;
  const menuItems: DrawerMenuItem[] = props.menuItems ?? [];
  const drawerStatus = useDrawerStatus();
  const insets = useSafeAreaInsets();
  const [hasPin, setHasPin] = useState<boolean>(false);
  const [hasBiometric, setHasBiometric] = useState<boolean>(false);
  const [biometricAvailable] = useState<boolean>(isBiometricAvailable);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [sendingReset, setSendingReset] = useState<boolean>(false);
  // Open jobs and open queries for the client an adviser is viewing, null until loaded
  const [aasCounts, setAasCounts] = useState<{ jobs: number; queries: number } | null>(null);

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        if (!userData?.authToken) {
          setCurrentUserName(null);
          setUserEmail(null);
          return;
        }

        const userName = await getLinkedUsers(userData.authToken);
        setCurrentUserName(userName?.fullName || "User");
        setUserEmail(userName?.emailAddress || null);
      } catch (error) {
        console.error("Failed to fetch user data:", error);
        setCurrentUserName("Error loading user");
      }
    };

    fetchUserData();
  }, [userData?.authToken]);

  // Re-check each time the drawer opens, since PIN and biometric setup happen on other screens.
  const refreshLoginMethods = () => {
    hasPinRegistration().then(setHasPin);
    isBiometricEnabled().then(setHasBiometric);
  };

  useEffect(() => {
    if (drawerStatus === "open") refreshLoginMethods();
  }, [drawerStatus]);

  // Refreshed each time the drawer opens in client view, so the badges stay current
  const viewingAccountId = viewingClient ? userData?.accountId : undefined;
  useEffect(() => {
    if (!viewingAccountId || !userData?.authToken) {
      setAasCounts(null);
      return;
    }
    if (drawerStatus !== "open") return;
    let cancelled = false;
    getAdviserAccountJobs(userData.authToken, viewingAccountId).then((result) => {
      if (cancelled || !result) return;
      const items = result.items ?? [];
      setAasCounts({
        jobs: items.filter((j) => !j.completedDate).length,
        queries: items.reduce((sum, j) => sum + (j.openQueryCount ?? 0), 0),
      });
    });
    return () => {
      cancelled = true;
    };
  }, [drawerStatus, viewingAccountId, userData?.authToken]);

  const openPinSetup = () => {
    navigation.closeDrawer();
    navigationRef.navigate("PinSetup", { mode: "settings" });
  };

  // Only forget the PIN on this phone once the server confirms it's revoked; otherwise the
  // server keeps the registration and blocks the next user from setting up a PIN here.
  const turnOffPin = async () => {
    const registration = await getPinRegistration();
    if (!registration) {
      setHasPin(false);
      return;
    }

    if (!userData?.authToken) {
      Alert.alert(
        "Session expired",
        "Please log in again, then turn off PIN login."
      );
      return;
    }

    const result = await revokePin(userData.authToken, registration.deviceId);
    if (!result.success) {
      Alert.alert("PIN login is still on", result.message);
      return;
    }

    await clearPinRegistration();
    setHasPin(false);
    Alert.alert(
      "PIN login turned off",
      "You'll need your password to log in on this device."
    );
  };

  const handlePinPress = () => {
    if (!hasPin && hasBiometric) {
      Alert.alert(
        "PIN Login",
        "Setting up a PIN will turn off biometric login on this device.",
        [
          { text: "Set Up PIN", onPress: openPinSetup },
          { text: "Cancel", style: "cancel" },
        ]
      );
      return;
    }

    if (!hasPin) {
      openPinSetup();
      return;
    }

    Alert.alert("PIN Login", "PIN login is on for this device.", [
      { text: "Change PIN", onPress: openPinSetup },
      { text: "Turn Off", style: "destructive", onPress: turnOffPin },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const turnOnBiometric = async () => {
    if (!userData?.authToken) {
      Alert.alert(
        "Session expired",
        "Please log in again, then turn on biometric login."
      );
      return;
    }

    const result = await enableBiometricLogin(userData.authToken);
    refreshLoginMethods();
    if (!result.success) {
      Alert.alert("Biometric login is off", result.message);
      return;
    }
    Alert.alert(
      "Biometric login turned on",
      "Next time, you can log in with your fingerprint or face on this device."
    );
  };

  const turnOffBiometric = async () => {
    if (!userData?.authToken) {
      Alert.alert(
        "Session expired",
        "Please log in again, then turn off biometric login."
      );
      return;
    }

    const result = await disableBiometricLogin(userData.authToken);
    if (!result.success) {
      Alert.alert("Biometric login is still on", result.message);
      return;
    }
    setHasBiometric(false);
    Alert.alert(
      "Biometric login turned off",
      "You'll need your password to log in on this device."
    );
  };

  const handleBiometricPress = () => {
    if (hasBiometric) {
      Alert.alert("Biometric Login", "Biometric login is on for this device.", [
        { text: "Turn Off", style: "destructive", onPress: turnOffBiometric },
        { text: "Cancel", style: "cancel" },
      ]);
      return;
    }

    // One quick-login method per device, so say so before replacing the PIN.
    if (hasPin) {
      Alert.alert(
        "Biometric Login",
        "Turning on biometric login will turn off PIN login on this device.",
        [
          { text: "Turn On", onPress: turnOnBiometric },
          { text: "Cancel", style: "cancel" },
        ]
      );
      return;
    }

    turnOnBiometric();
  };

  const sendResetEmail = async (email: string) => {
    setSendingReset(true);
    try {
      const result = await requestPasswordReset(email);
      if (!result) {
        throw new Error("Unexpected Error");
      }
      Alert.alert(result.success ? "Success" : "Error", result.message);
    } catch (error: any) {
      Alert.alert(
        "Error",
        error.message || "Failed to send password reset request"
      );
    } finally {
      setSendingReset(false);
    }
  };

  const handleResetPasswordPress = () => {
    if (sendingReset) return;

    if (!userEmail) {
      Alert.alert(
        "Reset Password",
        "We couldn't find the email address for your account. Please log out and use \"Forgot Password?\" on the login screen."
      );
      return;
    }

    Alert.alert(
      "Reset Password",
      `We'll send a password reset link to ${userEmail}.`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Send", onPress: () => sendResetEmail(userEmail) },
      ]
    );
  };

  const focusedRouteName = state.routes[state.index].name;

  const renderRow = (
    label: string,
    onPress: () => void,
    options: { focused?: boolean; disabled?: boolean; badge?: Badge } = {}
  ) => {
    const badge = options.badge && options.badge.count > 0 ? options.badge : null;
    return (
      <TouchableOpacity
        key={label}
        style={[styles.row, options.focused && styles.rowFocused]}
        onPress={onPress}
        disabled={options.disabled}
        activeOpacity={0.6}
        accessibilityRole="button"
        accessibilityLabel={badge ? `${label}, ${badge.count}` : label}
      >
        <Text style={styles.rowText}>{label}</Text>
        <View style={styles.rowEnd}>
          {badge && (
            <View style={[styles.badge, badge.tone === "alert" && styles.badgeAlert]}>
              <Text style={[styles.badgeText, badge.tone === "alert" && styles.badgeTextAlert]}>
                {badge.count}
              </Text>
            </View>
          )}
          <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
        </View>
      </TouchableOpacity>
    );
  };

  const sectionHeading = (title: string) => (
    <Text style={styles.sectionHeading} accessibilityRole="header">
      {title}
    </Text>
  );

  return (
    <View style={styles.container}>
      <DrawerContentScrollView
        {...props}
        contentContainerStyle={{ paddingTop: insets.top }}
      >
        <View style={styles.topRow}>
          {/* An adviser inside a client account sees which client, not their own profile */}
          {viewingClient ? (
            <View style={styles.clientInfo}>
              <Text style={styles.clientLabel}>Viewing client</Text>
              <Text style={styles.clientName} numberOfLines={2}>
                {currentAccountName || viewingClient.accountName}
              </Text>
              {!!viewingClient.clientNames && (
                <Text style={styles.subtitle} numberOfLines={1}>
                  {viewingClient.clientNames}
                </Text>
              )}
            </View>
          ) : (
            <View style={styles.flex} />
          )}
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => navigation.closeDrawer()}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Close menu"
          >
            <Ionicons name="close" size={26} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {!viewingClient && (
          <View style={styles.profile}>
            <View style={styles.avatar}>
              <Text style={styles.initials}>
                {getInitials(currentUserName || "") || "?"}
              </Text>
            </View>
            <View style={styles.profileText}>
              <Text style={styles.userName} numberOfLines={1}>
                {currentUserName || "User"}
              </Text>
              {userEmail && (
                <Text style={styles.subtitle} numberOfLines={1}>
                  {userEmail}
                </Text>
              )}
            </View>
          </View>
        )}

        {viewingClient && (
          <View style={styles.section}>
            {sectionHeading("Work with AAS")}
            {renderRow(
              "Jobs",
              () => {
                navigation.navigate("MainTabs", { screen: "Jobs" });
                navigation.closeDrawer();
              },
              { badge: aasCounts ? { count: aasCounts.jobs, tone: "info" } : undefined }
            )}
            {renderRow(
              "Queries",
              () => Alert.alert("Queries", "Coming soon."),
              { badge: aasCounts ? { count: aasCounts.queries, tone: "alert" } : undefined }
            )}
          </View>
        )}

        {menuItems.length > 0 && (
          <View style={styles.section}>
            {viewingClient && sectionHeading("Client account")}
            {/* Each menu item is a full-screen drawer screen; nothing is
                highlighted while the bottom tabs (MainTabs) are open. */}
            {menuItems.map((item) =>
              renderRow(
                item.label,
                () => {
                  navigation.navigate(
                    item.screen,
                    item.tab ? { screen: item.tab } : undefined
                  );
                  navigation.closeDrawer();
                },
                { focused: !item.tab && item.screen === focusedRouteName }
              )
            )}
          </View>
        )}

        {/* PIN and password belong to the adviser's own login, which the adviser
            menu already offers; they don't belong in a client's account view. */}
        {!viewingClient && (
          <View style={styles.section}>
            {(biometricAvailable || hasBiometric) &&
              renderRow(
                hasBiometric ? "Biometric login" : "Set up biometric login",
                handleBiometricPress
              )}
            {renderRow(hasPin ? "PIN login" : "Set up PIN login", handlePinPress)}
            {renderRow(
              sendingReset ? "Sending..." : "Reset password",
              handleResetPasswordPress,
              { disabled: sendingReset }
            )}
          </View>
        )}
      </DrawerContentScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        {/* Inside a client account the adviser leaves the client, not the app;
            they log out from the adviser dashboard. */}
        {viewingClient ? (
          <TouchableOpacity
            onPress={() => {
              navigation.closeDrawer();
              exitClient();
            }}
            hitSlop={8}
            accessibilityRole="button"
          >
            <View style={styles.backRow}>
              <Text style={[styles.rowText, styles.backText]}>
                Back to adviser dashboard
              </Text>
              <Ionicons name="chevron-forward" size={18} color={colors.link} />
            </View>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            onPress={() =>
              handleLogout(true, resetAuthState, userData?.authToken)
            }
            hitSlop={8}
            accessibilityRole="button"
          >
            <Text style={styles.logoutText}>Log out</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingBottom: 12,
  },
  flex: {
    flex: 1,
  },
  closeButton: {
    padding: 8,
    marginRight: 4,
  },
  profile: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  initials: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: RFPercentage(2),
    letterSpacing: 0.5,
  },
  profileText: {
    flex: 1,
    marginLeft: 12,
  },
  userName: {
    fontSize: RFPercentage(2.2),
    fontWeight: "bold",
    color: colors.primary,
  },
  subtitle: {
    fontSize: RFPercentage(1.7),
    color: "#6B7280",
    marginTop: 2,
  },
  section: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#E5E7EB",
    paddingVertical: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  clientInfo: {
    flex: 1,
    paddingLeft: 16,
    paddingRight: 8,
    paddingTop: 8,
  },
  sectionHeading: {
    fontSize: RFPercentage(1.5),
    fontWeight: "bold",
    color: "#6B7280",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 2,
  },
  rowEnd: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  badge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#E1EAF8",
  },
  badgeAlert: {
    backgroundColor: OVERDUE_COLOR,
  },
  badgeText: {
    fontSize: RFPercentage(1.5),
    fontWeight: "bold",
    color: colors.link,
  },
  badgeTextAlert: {
    color: "#fff",
  },
  clientLabel: {
    fontSize: RFPercentage(1.6),
    fontWeight: "bold",
    color: "#6B7280",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  clientName: {
    fontSize: RFPercentage(2.1),
    fontWeight: "bold",
    color: colors.primary,
    marginTop: 4,
  },
  backRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backText: {
    color: colors.link,
  },
  rowFocused: {
    backgroundColor: colors.primarySoft,
  },
  rowText: {
    fontSize: RFPercentage(2),
    fontWeight: "600",
    color: colors.primary,
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#E5E7EB",
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  logoutText: {
    fontSize: RFPercentage(2),
    fontWeight: "bold",
    color: "#DC2626",
  },
});
