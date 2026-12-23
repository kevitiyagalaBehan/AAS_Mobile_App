import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  View,
  Text,
  TextInput,
  Alert,
  StyleSheet,
  TouchableOpacity,
  Modal,
  useWindowDimensions,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { FontAwesome, Ionicons } from "@expo/vector-icons";
import {
  loginUser,
  loginWithBiometric,
  requestPasswordReset,
} from "../utils/pimsApi";
import {
  clearBiometricRegistration,
  isBiometricEnabled,
  readBiometricToken,
} from "../utils/biometricStorage";
import { buildDeviceInfo } from "../utils/deviceInfo";
import PracticeLogo from "../../components/PracticeLogo";
import { RootStackParamList } from "../navigation/types";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { RFPercentage } from "react-native-responsive-fontsize";
import { useSession } from "../../hooks/useSession";
import { colors } from "../theme/colors";

// The biometric prompt opens by itself once per app launch. After a logout the user taps the
// button instead, so logging out doesn't immediately ask for a fingerprint.
let launchPromptShown = false;

export default function LoginScreen() {
  const { startSession, enterApp } = useSession();
  const { width, height } = useWindowDimensions();
  const [biometricOn, setBiometricOn] = useState<boolean>(false);
  const [biometricBusy, setBiometricBusy] = useState<boolean>(false);
  const [username, setUsername] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [secureTextEntry, setSecureTextEntry] = useState<boolean>(true);
  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [email, setEmail] = useState<string>("");
  const [emailError, setEmailError] = useState<string>("");
  const navigation =
    useNavigation<StackNavigationProp<RootStackParamList, "Login">>();

  const validateEmail = (email: string) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  };

  useEffect(() => {
    isBiometricEnabled().then((enabled) => {
      setBiometricOn(enabled);
      if (enabled && !launchPromptShown) {
        launchPromptShown = true;
        handleBiometricLogin();
      }
    });
  }, []);

  const turnOffBiometricHere = (title: string, message: string) => {
    setBiometricOn(false);
    Alert.alert(title, message);
  };

  const handleBiometricLogin = async () => {
    const read = await readBiometricToken();

    switch (read.status) {
      case "cancelled":
        return;
      case "lockout":
        Alert.alert(
          "Too many attempts",
          "Biometrics is locked on this phone for now. Please log in with your password."
        );
        return;
      case "invalidated":
        turnOffBiometricHere(
          "Biometric login turned off",
          "The fingerprints or face on this phone have changed. Log in with your password, then turn biometric login on again."
        );
        return;
      case "error":
        Alert.alert(
          "Biometric login failed",
          "Please try again or log in with your password."
        );
        return;
    }

    setBiometricBusy(true);
    try {
      const deviceInfo = await buildDeviceInfo();
      const result = await loginWithBiometric(read.token, deviceInfo);

      switch (result.status) {
        case "success":
          await startSession(result.login, result.practice);
          enterApp(result.login);
          return;
        case "disabled":
          await clearBiometricRegistration();
          turnOffBiometricHere("Biometric login turned off", result.message);
          return;
        case "error":
          Alert.alert("Login Error", result.message);
          return;
      }
    } finally {
      setBiometricBusy(false);
    }
  };

  const handleLogin = async () => {
    try {
      const deviceInfo = await buildDeviceInfo();
      const result = await loginUser(username, password, deviceInfo);

      if (!result.success) throw new Error(result.message);

      await startSession(result.login, result.practice);

      // Users who already have a quick-login method only reach this screen if they forgot
      // it or are a different person on a shared device, so offer (re)setup every time.
      navigation.replace("LoginMethodSetup");
    } catch (error: any) {
      Alert.alert("Login Error", error.message);
    }
  };

  const handleEmailChange = (text: string) => {
    setEmail(text);
    if (emailError) setEmailError("");
  };

  const handleForgotPasswordSubmit = async () => {
    if (!email) {
      setEmailError("Email is required");
      return;
    }

    if (!validateEmail(email)) {
      setEmailError("Please enter a valid email address");
      return;
    }

    try {
      const result = await requestPasswordReset(email);

      if (result) {
        Alert.alert(result.success ? "Success" : "Error", result.message, [
          {
            text: "OK",
            onPress: () => {
              if (result.success) {
                setModalVisible(false);
                setEmail("");
                setEmailError("");
              }
            },
          },
        ]);
      } else {
        throw new Error("Unexpected Error");
      }
    } catch (error: any) {
      Alert.alert(
        "Error",
        error.message || "Something went wrong. Please try again."
      );
    }
  };

  const styles = getStyles(width, height);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        <PracticeLogo
          style={styles.logo}
          practiceLogoStyle={styles.practiceLogo}
        />

        <TextInput
          style={styles.input}
          placeholder="Enter username"
          onChangeText={setUsername}
          value={username}
          autoCapitalize="none"
          placeholderTextColor="#999"
        />

        <View style={styles.passwordContainer}>
          <TextInput
            style={styles.passwordInput}
            placeholder="Enter password"
            secureTextEntry={secureTextEntry}
            onChangeText={setPassword}
            value={password}
            autoCapitalize="none"
            placeholderTextColor="#999"
          />
          <TouchableOpacity
            onPress={() => setSecureTextEntry(!secureTextEntry)}
            style={styles.eyeIconContainer}
          >
            <FontAwesome
              name={secureTextEntry ? "eye" : "eye-slash"}
              size={20}
              color="#666"
            />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.loginButton}
          onPress={handleLogin}
          activeOpacity={0.8}
        >
          <Text style={styles.loginButtonText}>Login</Text>
        </TouchableOpacity>

        {biometricOn && (
          <TouchableOpacity
            style={styles.biometricButton}
            onPress={handleBiometricLogin}
            disabled={biometricBusy}
            activeOpacity={0.8}
          >
            {biometricBusy ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <>
                <Ionicons name="finger-print" size={22} color={colors.primary} />
                <Text style={styles.biometricButtonText}>
                  Log in with fingerprint or face
                </Text>
              </>
            )}
          </TouchableOpacity>
        )}

        <TouchableOpacity
          onPress={() => setModalVisible(true)}
          activeOpacity={0.2}
        >
          <Text style={styles.forgotPassword}>Forgot Password?</Text>
        </TouchableOpacity>

        <Modal
          animationType="fade"
          transparent={true}
          visible={modalVisible}
          onRequestClose={() => {
            setModalVisible(false);
            setEmail("");
            setEmailError("");
          }}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Forgot Password</Text>

              <Text style={styles.modalText}>
                Enter your email address and we'll send you a link to reset your
                password.
              </Text>

              <TextInput
                style={[
                  styles.modalInput,
                  emailError ? styles.inputError : null,
                ]}
                placeholder="Enter your email"
                placeholderTextColor="#999"
                onChangeText={handleEmailChange}
                value={email}
                autoCapitalize="none"
                keyboardType="email-address"
                autoFocus={true}
              />

              {emailError ? (
                <Text style={styles.errorText}>{emailError}</Text>
              ) : null}

              <View style={styles.buttonContainer}>
                <TouchableOpacity
                  style={[styles.button, styles.closeButton]}
                  onPress={() => {
                    setModalVisible(false);
                    setEmail("");
                    setEmailError("");
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={styles.buttonText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.button, styles.submitButton]}
                  onPress={handleForgotPasswordSubmit}
                  activeOpacity={0.8}
                >
                  <Text style={styles.buttonText}>Send</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const getStyles = (width: number, height: number) =>
  StyleSheet.create({
    container: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: "#fff",
      paddingHorizontal: 20,
    },
    logo: {
      width: width * 0.5,
      height: height * 0.2,
      //marginBottom: height * 0.05,
    },
    practiceLogo: {
      marginBottom: height * 0.03,
    },
    input: {
      width: "100%",
      padding: 15,
      borderWidth: 1,
      borderColor: "#ddd",
      borderRadius: 10,
      marginBottom: height * 0.01,
      fontSize: RFPercentage(2),
      color: "#333",
    },
    passwordContainer: {
      flexDirection: "row",
      alignItems: "center",
      width: "100%",
      borderWidth: 1,
      borderColor: "#ddd",
      borderRadius: 10,
      marginBottom: height * 0.02,
    },
    passwordInput: {
      flex: 1,
      padding: 15,
      fontSize: RFPercentage(2),
      color: "#333",
    },
    eyeIconContainer: {
      padding: 10,
      marginRight: width * 0.01,
    },
    loginButton: {
      backgroundColor: colors.primary,
      padding: 15,
      borderRadius: 10,
      width: "100%",
      alignItems: "center",
      marginBottom: height * 0.02,
    },
    loginButtonText: {
      color: "#fff",
      fontSize: RFPercentage(2),
      fontWeight: "bold",
    },
    biometricButton: {
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      gap: 8,
      width: "100%",
      padding: 14,
      borderWidth: 1,
      borderColor: colors.primary,
      borderRadius: 10,
      marginBottom: height * 0.02,
    },
    biometricButtonText: {
      color: colors.primary,
      fontSize: RFPercentage(2),
      fontWeight: "bold",
    },
    forgotPassword: {
      color: colors.primary,
      fontSize: RFPercentage(2),
      textDecorationLine: "underline",
    },
    modalContainer: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: "rgba(0,0,0,0.5)",
    },
    modalContent: {
      width: width * 0.85,
      backgroundColor: "white",
      borderRadius: 10,
      padding: 20,
    },
    modalTitle: {
      fontSize: RFPercentage(2.5),
      fontWeight: "bold",
      color: colors.primary,
      marginBottom: height * 0.02,
      textAlign: "center",
    },
    modalText: {
      fontSize: RFPercentage(2),
      color: "#666",
      marginBottom: height * 0.02,
      textAlign: "center",
    },
    modalInput: {
      width: "100%",
      padding: 12,
      borderWidth: 1,
      borderColor: "#ddd",
      borderRadius: 10,
      marginBottom: height * 0.01,
      fontSize: RFPercentage(2),
    },
    inputError: {
      borderColor: "#ff4444",
    },
    errorText: {
      color: "#ff4444",
      fontSize: RFPercentage(2),
      marginBottom: height * 0.015,
      paddingHorizontal: width * 0.005,
    },
    buttonContainer: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginTop: height * 0.01,
    },
    button: {
      padding: 12,
      borderRadius: 10,
      width: "48%",
      alignItems: "center",
    },
    submitButton: {
      backgroundColor: colors.primary,
    },
    closeButton: {
      backgroundColor: "#ccc",
    },
    buttonText: {
      color: "white",
      fontSize: RFPercentage(2),
      fontWeight: "bold",
    },
  });
