import React, { useState } from "react";
import {
  View,
  Text,
  Alert,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  ScrollView,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { SafeAreaView } from "react-native-safe-area-context";
import { RFPercentage } from "react-native-responsive-fontsize";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { useSession } from "../../hooks/useSession";
import { PIN_LENGTH } from "../utils/pinStorage";
import { isBiometricAvailable } from "../utils/biometricStorage";
import { enableBiometricLogin } from "../utils/loginMethods";
import { RootStackParamList } from "../navigation/types";
import { colors } from "../theme/colors";

type MethodId = "biometric" | "pin";

interface Method {
  id: MethodId;
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
}

const BIOMETRIC_METHOD: Method = {
  id: "biometric",
  title: "Fingerprint or face",
  description: "Log in with your phone's biometric unlock",
  icon: "finger-print",
};

const PIN_METHOD: Method = {
  id: "pin",
  title: "PIN",
  description: `Log in with a ${PIN_LENGTH}-digit PIN`,
  icon: "keypad-outline",
};

// Shown after every password login: the user picks one quick-login method for this device.
export default function LoginMethodSetupScreen() {
  const { userData } = useAuth();
  const { enterApp } = useSession();
  const navigation =
    useNavigation<StackNavigationProp<RootStackParamList, "LoginMethodSetup">>();
  const { width, height } = useWindowDimensions();
  const styles = getStyles(width, height);

  // Biometrics is only offered when the phone has a strong (Class 3) biometric enrolled.
  const [methods] = useState<Method[]>(() =>
    isBiometricAvailable() ? [BIOMETRIC_METHOD, PIN_METHOD] : [PIN_METHOD]
  );
  const [selected, setSelected] = useState<MethodId>(methods[0].id);
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const showsBiometric = methods.some((m) => m.id === "biometric");

  const skip = () => {
    if (userData) enterApp(userData);
  };

  const turnOnBiometric = async () => {
    if (!userData?.authToken) {
      Alert.alert("Session expired", "Please log in again to turn on biometric login.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const result = await enableBiometricLogin(userData.authToken);
      if (!result.success) {
        setError(result.message);
        return;
      }
      Alert.alert(
        "Biometric login turned on",
        "Next time, you can log in with your fingerprint or face on this device.",
        [{ text: "OK", onPress: skip }]
      );
    } finally {
      setLoading(false);
    }
  };

  const turnOn = () => {
    switch (selected) {
      case "biometric":
        turnOnBiometric();
        return;
      case "pin":
        navigation.navigate("PinSetup", { mode: "afterLogin" });
        return;
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Scrolls only when large text or display-size settings make the screen taller than the phone. */}
      <ScrollView contentContainerStyle={styles.container} bounces={false}>
        <View style={styles.content}>
          <View style={styles.badge}>
            <Ionicons
              name="shield-checkmark-outline"
              size={RFPercentage(4.5)}
              color={colors.link}
            />
          </View>

          <Text style={styles.title}>You're signed in</Text>
          <Text style={styles.subtitle}>
            Choose a faster way to log in next time on this phone.
            {showsBiometric && " Your biometric data never leaves this phone."}
          </Text>

          <View accessibilityRole="radiogroup" style={styles.options}>
            {methods.map((method) => {
              const isSelected = method.id === selected;
              return (
                <TouchableOpacity
                  key={method.id}
                  onPress={() => {
                    setSelected(method.id);
                    if (error) setError("");
                  }}
                  disabled={loading}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: isSelected }}
                  accessibilityLabel={`${method.title}. ${method.description}`}
                  style={[styles.option, isSelected && styles.optionSelected]}
                >
                  <View style={styles.optionIcon}>
                    <Ionicons
                      name={method.icon}
                      size={RFPercentage(3)}
                      color={colors.primary}
                    />
                  </View>
                  <View style={styles.optionText}>
                    <Text style={styles.optionTitle}>{method.title}</Text>
                    <Text style={styles.optionDescription}>
                      {method.description}
                    </Text>
                  </View>
                  <View
                    style={[styles.radio, isSelected && styles.radioSelected]}
                  >
                    {isSelected && <View style={styles.radioDot} />}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.errorText}>{error}</Text>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity
            onPress={turnOn}
            disabled={loading}
            style={[styles.primaryButton, loading && styles.buttonDisabled]}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.primaryText}>Turn on</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={skip}
            disabled={loading}
            style={styles.secondaryButton}
          >
            <Text style={styles.secondaryText}>Not now</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = (width: number, height: number) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: "#fff",
    },
    container: {
      flexGrow: 1,
      justifyContent: "space-between",
      paddingHorizontal: 20,
      paddingVertical: 16,
    },
    content: {
      alignItems: "center",
      paddingTop: height * 0.06,
    },
    badge: {
      width: width * 0.2,
      height: width * 0.2,
      borderRadius: 20,
      backgroundColor: "#E8F2FB",
      justifyContent: "center",
      alignItems: "center",
      marginBottom: height * 0.025,
    },
    title: {
      fontSize: RFPercentage(3.2),
      fontWeight: "bold",
      color: colors.primary,
      marginBottom: height * 0.012,
      textAlign: "center",
    },
    subtitle: {
      fontSize: RFPercentage(2),
      color: "#666",
      textAlign: "center",
      lineHeight: RFPercentage(3),
      marginBottom: height * 0.03,
    },
    options: {
      alignSelf: "stretch",
      gap: 12,
    },
    option: {
      flexDirection: "row",
      alignItems: "center",
      padding: 14,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: "#D9D9D9",
      backgroundColor: "#fff",
    },
    optionSelected: {
      borderWidth: 2,
      borderColor: colors.primary,
      backgroundColor: "#F4F8FD",
    },
    optionIcon: {
      width: RFPercentage(6),
      height: RFPercentage(6),
      borderRadius: 10,
      backgroundColor: colors.primarySoft,
      justifyContent: "center",
      alignItems: "center",
      marginRight: 14,
    },
    optionText: {
      flex: 1,
    },
    optionTitle: {
      fontSize: RFPercentage(2.2),
      fontWeight: "bold",
      color: colors.primary,
    },
    optionDescription: {
      fontSize: RFPercentage(1.8),
      color: "#666",
      marginTop: 2,
    },
    radio: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 2,
      borderColor: "#999",
      justifyContent: "center",
      alignItems: "center",
      marginLeft: 10,
    },
    radioSelected: {
      borderColor: colors.primary,
    },
    radioDot: {
      width: 11,
      height: 11,
      borderRadius: 6,
      backgroundColor: colors.primary,
    },
    errorText: {
      minHeight: RFPercentage(4),
      color: "#ff4444",
      fontSize: RFPercentage(1.9),
      textAlign: "center",
      marginTop: height * 0.015,
    },
    buttonDisabled: {
      opacity: 0.7,
    },
    actions: {
      alignItems: "center",
      paddingTop: height * 0.03,
    },
    primaryButton: {
      alignSelf: "stretch",
      backgroundColor: colors.primary,
      borderRadius: 12,
      paddingVertical: 15,
      alignItems: "center",
    },
    primaryText: {
      color: "#fff",
      fontSize: RFPercentage(2.2),
      fontWeight: "bold",
    },
    secondaryButton: {
      marginTop: height * 0.012,
      padding: 10,
    },
    secondaryText: {
      color: colors.link,
      fontSize: RFPercentage(2),
      fontWeight: "600",
    },
  });
