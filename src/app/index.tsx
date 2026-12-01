
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { router } from "expo-router";

export default function HomeScreen() {
  const robotConnected = false;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      {/* Header */}
      <Text style={styles.title}>
        🤖 Elderly Care
      </Text>

      <Text style={styles.subtitle}>
        Your Smart Elderly Care Assistant
      </Text>

      {/* Yalora Status */}
      <View style={styles.status}>
        <Text style={styles.yaloraTitle}>
          Yalora
        </Text>

        <Text style={styles.statusLabel}>
          Robot Status
        </Text>

        <View style={styles.statusRow}>
          <View
            style={[
              styles.statusDot,
              robotConnected
                ? styles.connectedDot
                : styles.disconnectedDot,
            ]}
          />

          <Text
            style={[
              styles.statusText,
              robotConnected
                ? styles.connectedText
                : styles.disconnectedText,
            ]}
          >
            {robotConnected
              ? "Connected"
              : "Not Connected - Demo"}
          </Text>
        </View>
      </View>

      {/* Dashboard */}
      <Text style={styles.heading}>
        Dashboard
      </Text>

      {/* Medications */}
      <Pressable
        style={({ pressed }) => [
          styles.card,
          pressed && styles.pressedCard,
        ]}
        onPress={() => router.push("/medications")}
      >
        <Text style={styles.cardTitle}>
          💊 Medications
        </Text>

        <Text style={styles.description}>
          Manage medicines and schedules
        </Text>

        <Text style={styles.openText}>
          Open Medications →
        </Text>
      </Pressable>

      {/* Contacts */}
      <Pressable
        style={({ pressed }) => [
          styles.card,
          pressed && styles.pressedCard,
        ]}
        onPress={() => router.push("/explore")}
      >
        <Text style={styles.cardTitle}>
          📞 Contacts
        </Text>

        <Text style={styles.description}>
          Manage family and emergency contacts
        </Text>

        <Text style={styles.openText}>
          Open Contacts →
        </Text>
      </Pressable>

      {/* Patient Profile */}
      <Pressable
        style={({ pressed }) => [
          styles.card,
          pressed && styles.pressedCard,
        ]}
        onPress={() => router.push("/patient-profile")}
      >
        <Text style={styles.cardTitle}>
          👤 Patient Profile
        </Text>

        <Text style={styles.description}>
          Manage patient information
        </Text>

        <Text style={styles.openText}>
          Open Patient Profile →
        </Text>
      </Pressable>

      {/* Notifications */}
      <Pressable
        style={({ pressed }) => [
          styles.card,
          pressed && styles.pressedCard,
        ]}
        onPress={() => router.push("/notifications")}
      >
        <Text style={styles.cardTitle}>
          🔔 Notifications
        </Text>

        <Text style={styles.description}>
          Medication reminders and robot alerts
        </Text>

        <Text style={styles.openText}>
          Open Notifications →
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFF5F8",
  },

  content: {
    padding: 20,
    paddingBottom: 60,
  },

  title: {
    fontSize: 30,
    fontWeight: "bold",
    color: "#9D4167",
    marginTop: 30,
  },

  subtitle: {
    fontSize: 15,
    color: "#B54D78",
    marginBottom: 25,
  },

  status: {
    backgroundColor: "#FADCE8",
    padding: 20,
    borderRadius: 20,
    marginBottom: 25,
    borderWidth: 1,
    borderColor: "#F5C2D7",
  },

  yaloraTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#9D4167",
    marginBottom: 10,
  },

  statusLabel: {
    fontSize: 17,
    fontWeight: "600",
    color: "#5D2940",
    marginBottom: 12,
  },

  statusRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  statusDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginRight: 10,
  },

  connectedDot: {
    backgroundColor: "#22C55E",
  },

  disconnectedDot: {
    backgroundColor: "#991B1B",
  },

  statusText: {
    fontSize: 18,
    fontWeight: "600",
  },

  connectedText: {
    color: "#166534",
  },

  disconnectedText: {
    color: "#991B1B",
  },

  heading: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 15,
    color: "#9D4167",
  },

  card: {
    backgroundColor: "#FFEBF2",
    padding: 22,
    borderRadius: 18,
    marginBottom: 14,

    borderWidth: 1,
    borderColor: "#FADCE8",

    elevation: 3,
    shadowColor: "#B54D78",

    shadowOffset: {
      width: 0,
      height: 3,
    },

    shadowOpacity: 0.1,
    shadowRadius: 6,
  },

  pressedCard: {
    backgroundColor: "#FADCE8",
    opacity: 0.85,
  },

  cardTitle: {
    fontSize: 19,
    fontWeight: "bold",
    marginBottom: 8,
    color: "#9D4167",
  },

  description: {
    fontSize: 15,
    color: "#5D2940",
  },

  openText: {
    color: "#B54D78",
    fontWeight: "bold",
    marginTop: 12,
    fontSize: 14,
  },
});
