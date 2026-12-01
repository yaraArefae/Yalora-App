
import { useCallback, useState } from "react";

import {
    ActivityIndicator,
    Alert,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { useFocusEffect } from "expo-router";

// Medication data
type Medication = {
  id: string;
  name: string;
  times: string[];
};

type Reminder = {
  id: string;
  name: string;
  time: string;
};

// Storage keys
const MEDS_KEY = "demo_medications";
const ENABLED_KEY = "demo_reminders_enabled";
const IDS_KEY = "demo_reminder_notification_ids";

// Show notifications while app is open
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Format time
function displayTime(time: string) {
  const [hours, minutes] = time.split(":").map(Number);

  const period = hours >= 12 ? "مساءً" : "صباحًا";
  const hour12 = hours % 12 || 12;

  return `${hour12}:${String(minutes).padStart(2, "0")} ${period}`;
}

// Get all medication reminders
function getReminders(meds: Medication[]): Reminder[] {
  const result: Reminder[] = [];

  for (const med of meds) {
    if (!med || !Array.isArray(med.times)) continue;

    for (const time of med.times) {
      if (
        typeof time !== "string" ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)
      ) {
        continue;
      }

      result.push({
        id: med.id,
        name: med.name,
        time,
      });
    }
  }

  return result.sort((a, b) =>
    a.time.localeCompare(b.time)
  );
}

// Prepare Android notification channel
async function prepareNotifications() {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(
      "medications",
      {
        name: "Medication Reminders",
        importance:
          Notifications.AndroidImportance.HIGH,
        sound: "default",
      }
    );
  }
}

// Check notification permission
function permissionGranted(
  status: Notifications.NotificationPermissionsStatus
) {
  return (
    status.granted ||
    status.ios?.status ===
      Notifications.IosAuthorizationStatus.PROVISIONAL
  );
}

// Request permission
async function requestPermission() {
  await prepareNotifications();

  let status =
    await Notifications.getPermissionsAsync();

  if (!permissionGranted(status)) {
    status =
      await Notifications.requestPermissionsAsync();
  }

  return permissionGranted(status);
}

// Cancel only medication daily reminders
async function cancelOurReminders() {
  const stored = await AsyncStorage.getItem(IDS_KEY);

  const ids: string[] = stored
    ? JSON.parse(stored)
    : [];

  for (const id of ids) {
    await Notifications.cancelScheduledNotificationAsync(id);
  }

  await AsyncStorage.removeItem(IDS_KEY);
}

// Schedule daily reminders with medication names
async function scheduleReminders(meds: Medication[]) {
  const reminders = getReminders(meds);

  if (reminders.length > 50) {
    throw new Error(
      "عدد المواعيد كبير جدًا للتجربة. الحد الحالي 50 موعدًا."
    );
  }

  await prepareNotifications();
  await cancelOurReminders();

  const ids: string[] = [];

  for (const reminder of reminders) {
    const [hour, minute] =
      reminder.time.split(":").map(Number);

    const notificationId =
      await Notifications.scheduleNotificationAsync({
        content: {
          title: `💊 تذكير: ${reminder.name}`,
          body:
            `هذا موعد دواء ${reminder.name} ` +
            `المسجل الساعة ${displayTime(reminder.time)}. ` +
            "راجع تعليمات الوصفة الطبية.",

          sound: "default",

          data: {
            source: "elderly-care-medication",
            medicationId: reminder.id,
            time: reminder.time,
          },
        },

        trigger: {
          type:
            Notifications.SchedulableTriggerInputTypes.DAILY,
          hour,
          minute,

          ...(Platform.OS === "android"
            ? { channelId: "medications" }
            : {}),
        },
      });

    ids.push(notificationId);

    await AsyncStorage.setItem(
      IDS_KEY,
      JSON.stringify(ids)
    );
  }

  return reminders.length;
}

// Main screen
export default function NotificationsScreen() {
  const [medications, setMedications] = useState<Medication[]>([]);
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  // Selected medication for test notification
  const [
    selectedTestMedicationId,
    setSelectedTestMedicationId,
  ] = useState<string | null>(null);

  const reminders = getReminders(medications);

  // Load medication data when page opens
  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadData() {
        try {
          const raw =
            await AsyncStorage.getItem(MEDS_KEY);

          const value =
            await AsyncStorage.getItem(ENABLED_KEY);

          const parsed = raw ? JSON.parse(raw) : [];

          const meds: Medication[] = Array.isArray(parsed)
            ? parsed
            : [];

          const isEnabled = value === "true";

          if (!active) return;

          setMedications(meds);
          setEnabled(isEnabled);

          // Refresh scheduled reminders
          // after medication changes
          if (isEnabled) {
            const permission =
              await Notifications.getPermissionsAsync();

            if (permissionGranted(permission)) {
              await scheduleReminders(meds);
            } else if (active) {
              setEnabled(false);
            }
          }
        } catch {
          if (active) {
            Alert.alert(
              "Error",
              "تعذّر تحميل أو تحديث التذكيرات."
            );
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      }

      loadData();

      return () => {
        active = false;
      };
    }, [])
  );

  // Enable or update daily reminders
  async function enableReminders() {
    if (busy) return;

    if (reminders.length === 0) {
      Alert.alert(
        "No Medications",
        "أضيفي دواء وموعده من صفحة Medications أولًا."
      );
      return;
    }

    setBusy(true);

    try {
      const allowed = await requestPermission();

      if (!allowed) {
        Alert.alert(
          "Permission Required",
          "فعّلي الإشعارات من إعدادات الآيفون."
        );
        return;
      }

      const count =
        await scheduleReminders(medications);

      await AsyncStorage.setItem(
        ENABLED_KEY,
        "true"
      );

      setEnabled(true);

      Alert.alert(
        "Reminders Enabled",
        `تم جدولة ${count} تذكير يومي بالأدوية.`
      );
    } catch (error) {
      Alert.alert(
        "Error",
        error instanceof Error
          ? error.message
          : "تعذّر تفعيل التذكيرات."
      );
    } finally {
      setBusy(false);
    }
  }

  // Disable daily reminders
  async function disableReminders() {
    if (busy) return;

    setBusy(true);

    try {
      await cancelOurReminders();

      await AsyncStorage.setItem(
        ENABLED_KEY,
        "false"
      );

      setEnabled(false);

      Alert.alert(
        "Reminders Disabled",
        "تم إيقاف تذكيرات الأدوية اليومية."
      );
    } catch {
      Alert.alert(
        "Error",
        "تعذّر إيقاف التذكيرات."
      );
    } finally {
      setBusy(false);
    }
  }

  // Test notification after 10 seconds
  async function testNotification() {
    if (busy) return;

    // Find selected medication
    const medication =
      medications.find(
        (m) => m.id === selectedTestMedicationId
      ) ?? medications[0];

    if (!medication) {
      Alert.alert(
        "No Medications",
        "أضيفي دواء من صفحة Medications أولًا."
      );
      return;
    }

    setBusy(true);

    try {
      const allowed = await requestPermission();

      if (!allowed) {
        Alert.alert(
          "Permission Required",
          "اسمحي للتطبيق بإرسال الإشعارات."
        );
        return;
      }

      // Get selected medication times
      const medicationTimes = Array.isArray(medication.times)
        ? medication.times.map(displayTime).join("، ")
        : "";

      // Schedule test notification
      await Notifications.scheduleNotificationAsync({
        content: {
          title: `💊 تذكير تجريبي: ${medication.name}`,

          body:
            `هذا تذكير تجريبي بدواء ${medication.name}. ` +
            `المواعيد المسجلة: ${medicationTimes}. ` +
            "راجع تعليمات الوصفة الطبية.",

          sound: "default",

          data: {
            source: "medication-test",
            medicationId: medication.id,
          },
        },

        trigger: {
          type:
            Notifications.SchedulableTriggerInputTypes
              .TIME_INTERVAL,

          seconds: 10,

          ...(Platform.OS === "android"
            ? { channelId: "medications" }
            : {}),
        },
      });

      Alert.alert(
        "Test Scheduled",
        `رح يوصلك تذكير تجريبي بدواء ${medication.name} بعد 10 ثوانٍ.`
      );
    } catch {
      Alert.alert(
        "Error",
        "تعذّر جدولة تذكير الدواء."
      );
    } finally {
      setBusy(false);
    }
  }

  // Loading screen
  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator
          size="large"
          color="#B54D78"
        />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      {/* Header */}
      <Text style={styles.title}>
        🔔 Notifications
      </Text>

      <Text style={styles.subtitle}>
        Medication Reminders & Robot Alerts
      </Text>

      {/* Daily Medication Reminders */}
      <View style={styles.card}>
        <Text style={styles.heading}>
          💊 Medication Reminders
        </Text>

        <Text style={styles.description}>
          تذكيرات يومية بأسماء الأدوية حسب المواعيد
          المحفوظة بالتطبيق.
        </Text>

        <Text style={styles.status}>
          {enabled
            ? "🟢 Daily Reminders Enabled"
            : "⚪ Daily Reminders Disabled"}
        </Text>

        <Pressable
          style={[
            styles.primaryButton,
            busy && styles.disabled,
          ]}
          disabled={busy}
          onPress={enableReminders}
        >
          <Text style={styles.primaryText}>
            {enabled
              ? "🔄 Update Reminders — تحديث المواعيد"
              : "🔔 Enable Reminders — تفعيل التذكيرات"}
          </Text>
        </Pressable>

        {enabled && (
          <Pressable
            style={[
              styles.dangerButton,
              busy && styles.disabled,
            ]}
            disabled={busy}
            onPress={disableReminders}
          >
            <Text style={styles.dangerText}>
              🔕 Disable Reminders — إيقاف التذكيرات
            </Text>
          </Pressable>
        )}
      </View>

      {/* Scheduled Medications */}
      <Text style={styles.sectionTitle}>
        ⏰ Scheduled Medications ({reminders.length})
      </Text>

      {reminders.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.description}>
            ما في أدوية مجدولة بعد. أضيفي مواعيد من
            صفحة Medications.
          </Text>
        </View>
      ) : (
        reminders.map((item, index) => (
          <View
            key={`${item.id}-${item.time}-${index}`}
            style={styles.reminderCard}
          >
            <Text style={styles.medName}>
              💊 {item.name}
            </Text>

            <Text style={styles.reminderTime}>
              ⏰ {displayTime(item.time)}
            </Text>

            <Text style={styles.caption}>
              {enabled
                ? "Daily Reminder Enabled"
                : "Reminder Not Activated"}
            </Text>
          </View>
        ))
      )}

      {/* Test Medication Reminder */}
      <View style={styles.card}>
        <Text style={styles.heading}>
          🧪 Test Medication Reminder
        </Text>

        <Text style={styles.description}>
          اختاري الدواء اللي بدك تجربي تذكيره،
          وبعد 10 ثوانٍ رح يوصلك إشعار باسمه.
        </Text>

        {/* Medication selection */}
        {medications.length === 0 ? (
          <Text style={styles.description}>
            أضيفي دواء من صفحة Medications أولًا.
          </Text>
        ) : (
          medications.map((medication, index) => {
            const selected =
              selectedTestMedicationId === medication.id ||
              (selectedTestMedicationId === null && index === 0) ||
              (
                selectedTestMedicationId !== null &&
                !medications.some(
                  m => m.id === selectedTestMedicationId
                ) &&
                index === 0
              );

            return (
              <Pressable
                key={medication.id}
                onPress={() =>
                  setSelectedTestMedicationId(medication.id)
                }
                style={[
                  styles.medicationOption,
                  selected && styles.selectedMedication,
                ]}
              >
                <View style={styles.optionRow}>
                  <Text style={styles.optionIcon}>
                    {selected ? "🔘" : "⚪"}
                  </Text>

                  <View style={styles.optionInfo}>
                    <Text style={styles.optionName}>
                      💊 {medication.name}
                    </Text>

                    <Text style={styles.optionTimes}>
                      {Array.isArray(medication.times)
                        ? medication.times
                            .map(displayTime)
                            .join("، ")
                        : ""}
                    </Text>
                  </View>
                </View>
              </Pressable>
            );
          })
        )}

        {/* Test button */}
        <Pressable
          style={[
            styles.testButton,
            (busy || medications.length === 0) &&
              styles.disabled,
          ]}
          disabled={busy || medications.length === 0}
          onPress={testNotification}
        >
          <Text style={styles.testText}>
            🔔 Test Reminder After 10 Seconds
          </Text>
        </Pressable>

        <Text style={styles.testHint}>
          هذا اختبار فقط، وليس موعدًا فعليًا لأخذ الدواء.
        </Text>
      </View>

      {/* Emergency Alerts */}
      <View style={styles.card}>
        <Text style={styles.heading}>
          🚨 Emergency Alerts
        </Text>

        <Text style={styles.description}>
          تنبيهات SOS وحالة الروبوت وإشعارات العائلة
          رح نربطها بالـBackend والـRaspberry Pi لاحقًا.
        </Text>

        <Text style={styles.caption}>
          Not Connected — Demo
        </Text>
      </View>
    </ScrollView>
  );
}

// Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFF5F8",
  },

  content: {
    padding: 20,
    paddingBottom: 90,
  },

  loading: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  title: {
    fontSize: 30,
    fontWeight: "bold",
    color: "#B54D78",
    marginTop: 25,
  },

  subtitle: {
    color: "#8A6073",
    fontSize: 15,
    marginTop: 5,
    marginBottom: 22,
  },

  card: {
    backgroundColor: "#FFEBF2",
    padding: 20,
    borderRadius: 17,
    marginBottom: 18,
  },

  heading: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#5D2940",
    marginBottom: 12,
  },

  description: {
    fontSize: 15,
    color: "#8A6073",
    lineHeight: 23,
    marginBottom: 15,
  },

  status: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#B54D78",
    marginBottom: 18,
  },

  primaryButton: {
    backgroundColor: "#B54D78",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
  },

  primaryText: {
    color: "#FFEBF2",
    fontWeight: "bold",
    textAlign: "center",
  },

  disabled: {
    opacity: 0.5,
  },

  dangerButton: {
    backgroundColor: "#FEE2E2",
    padding: 15,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 12,
  },

  dangerText: {
    color: "#B91C1C",
    fontWeight: "bold",
  },

  sectionTitle: {
    color: "#5D2940",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 14,
  },

  reminderCard: {
    backgroundColor: "#FFEBF2",
    borderRadius: 15,
    padding: 18,
    marginBottom: 12,
  },

  medName: {
    color: "#5D2940",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 9,
  },

  reminderTime: {
    color: "#B54D78",
    fontSize: 16,
    marginBottom: 8,
  },

  caption: {
    fontSize: 13,
    color: "#94A3B8",
    marginTop: 5,
  },

  // Test selection
  medicationOption: {
    padding: 15,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#CBD5E1",
    backgroundColor: "#FFEBF2",
    marginBottom: 10,
  },

  selectedMedication: {
    borderColor: "#B54D78",
    backgroundColor: "#FADCE8",
  },

  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  optionIcon: {
    fontSize: 19,
  },

  optionInfo: {
    flex: 1,
  },

  optionName: {
    color: "#5D2940",
    fontWeight: "bold",
    fontSize: 16,
  },

  optionTimes: {
    color: "#8A6073",
    marginTop: 6,
    fontSize: 14,
  },

  testButton: {
    backgroundColor: "#0F766E",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 10,
  },

  testText: {
    color: "#FFEBF2",
    fontWeight: "bold",
    textAlign: "center",
  },

  testHint: {
    color: "#8A6073",
    fontSize: 12,
    textAlign: "center",
    marginTop: 12,
  },
});
