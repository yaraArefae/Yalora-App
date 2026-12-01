import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";

type PatientProfile = {
  fullName: string;
  age: string;
  gender: string;
  bloodType: string;
  language: string;
  allergies: string;
  chronicConditions: string;
  careNotes: string;
};

const STORAGE_KEY = "demo_patient_profile";

const EMPTY_PROFILE: PatientProfile = {
  fullName: "",
  age: "",
  gender: "",
  bloodType: "",
  language: "Auto",
  allergies: "",
  chronicConditions: "",
  careNotes: "",
};

const GENDERS = [
  { value: "Male", label: "ذكر / Male" },
  { value: "Female", label: "أنثى / Female" },
  { value: "Prefer not to say", label: "أفضل عدم التحديد" },
];

const BLOOD_TYPES = [
  "A+", "A-", "B+", "B-",
  "AB+", "AB-", "O+", "O-",
  "Unknown",
];

const LANGUAGES = [
  { value: "Auto", label: "تلقائي / Auto" },
  { value: "Arabic", label: "العربية / Arabic" },
  { value: "English", label: "English" },
];

export default function PatientProfileScreen() {
  const [profile, setProfile] = useState<PatientProfile>({
    ...EMPTY_PROFILE,
  });

  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Load saved profile
  useEffect(() => {
    async function loadProfile() {
      try {
        const data = await AsyncStorage.getItem(STORAGE_KEY);

        if (data) {
          const parsed = JSON.parse(data);

          if (
            parsed &&
            typeof parsed === "object" &&
            !Array.isArray(parsed)
          ) {
            setProfile({
              ...EMPTY_PROFILE,
              ...parsed,
            });
            setSaved(true);
          }
        }
      } catch {
        Alert.alert(
          "Error",
          "Could not load patient profile."
        );
      } finally {
        setLoaded(true);
      }
    }

    loadProfile();
  }, []);

  // Update any field
  function update(
    field: keyof PatientProfile,
    value: string
  ) {
    setProfile((current) => ({
      ...current,
      [field]: value,
    }));

    setSaved(false);
  }

  // Save patient profile
  async function saveProfile() {
    if (!loaded || saving) return;

    Keyboard.dismiss();

    if (!profile.fullName.trim()) {
      Alert.alert(
        "Missing Name",
        "Please enter the patient's full name."
      );
      return;
    }

    if (profile.age.trim()) {
      const age = Number(profile.age);

      if (
        !/^\d+$/.test(profile.age) ||
        age < 1 ||
        age > 120
      ) {
        Alert.alert(
          "Invalid Age",
          "يرجى إدخال عمر صحيح."
        );
        return;
      }
    }

    setSaving(true);

    try {
      const updated = {
        ...profile,
        fullName: profile.fullName.trim(),
        age: profile.age.trim(),
        allergies: profile.allergies.trim(),
        chronicConditions: profile.chronicConditions.trim(),
        careNotes: profile.careNotes.trim(),
      };

      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(updated)
      );

      setProfile(updated);
      setSaved(true);

      Alert.alert(
        "Success",
        "تم حفظ الملف الشخصي للمريض بنجاح!"
      );
    } catch {
      Alert.alert(
        "Error",
        "Could not save patient profile."
      );
    } finally {
      setSaving(false);
    }
  }

  // Clear demo profile
  function clearProfile() {
    Alert.alert(
      "Clear Patient Profile",
      "هل أنت متأكد من حذف بيانات الملف التجريبي؟",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await AsyncStorage.removeItem(STORAGE_KEY);
              setProfile({ ...EMPTY_PROFILE });
              setSaved(false);
            } catch {
              Alert.alert(
                "Error",
                "Could not clear the profile."
              );
            }
          },
        },
      ]
    );
  }

  if (!loaded) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator
          size="large"
          color="#B54D78"
        />
        <Text>Loading Patient Profile...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    >
      {/* Page Header */}
      <Text style={styles.title}>
        👤 Patient Profile
      </Text>

      <Text style={styles.subtitle}>
        Manage Patient Information
      </Text>

      <View style={styles.demoBox}>
        <Text style={styles.demoText}>
          Demo Mode — المعلومات محفوظة محليًا للتجربة فقط
        </Text>
      </View>

      {/* Personal Information */}
      <View style={styles.card}>
        <Text style={styles.heading}>
          👤 Personal Information
        </Text>

        {/* Full Name */}
        <Text style={styles.label}>
          Full Name — اسم المريض *
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Enter patient's full name"
          placeholderTextColor="#94A3B8"
          value={profile.fullName}
          onChangeText={(value) =>
            update("fullName", value)
          }
          maxLength={100}
        />

        <Text style={styles.hint}>
          أدخل اسم المريض الكامل
        </Text>

        {/* Age */}
        <Text style={styles.label}>
          Age — عمر المريض
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Example: 70"
          placeholderTextColor="#94A3B8"
          keyboardType="number-pad"
          value={profile.age}
          onChangeText={(value) =>
            update("age", value)
          }
          maxLength={3}
        />

        <Text style={styles.hint}>
          أدخل عمر المريض بالسنوات
        </Text>

        {/* Gender */}
        <Text style={styles.label}>
          Gender — الجنس
        </Text>

        <View style={styles.optionsContainer}>
          {GENDERS.map((item) => (
            <Pressable
              key={item.value}
              style={[
                styles.option,
                profile.gender === item.value &&
                  styles.selectedOption,
              ]}
              onPress={() =>
                update("gender", item.value)
              }
            >
              <Text
                style={[
                  styles.optionText,
                  profile.gender === item.value &&
                    styles.selectedText,
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Blood Type */}
        <Text style={styles.label}>
          🩸 Blood Type — فصيلة الدم
        </Text>

        <Text style={styles.hint}>
          اختار فصيلة الدم فقط إذا كانت معلومة ومؤكدة
        </Text>

        <View style={styles.optionsContainer}>
          {BLOOD_TYPES.map((type) => (
            <Pressable
              key={type}
              style={[
                styles.option,
                profile.bloodType === type &&
                  styles.selectedOption,
              ]}
              onPress={() =>
                update("bloodType", type)
              }
            >
              <Text
                style={[
                  styles.optionText,
                  profile.bloodType === type &&
                    styles.selectedText,
                ]}
              >
                {type}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Preferences */}
      <View style={styles.card}>
        <Text style={styles.heading}>
          🌐 Patient Preferences
        </Text>

        <Text style={styles.label}>
          Preferred Language — اللغة المفضلة
        </Text>

        <Text style={styles.hint}>
          اختار اللغة اللي بفضّل المريض يحكي فيها مع الروبوت
        </Text>

        <View style={styles.optionsContainer}>
          {LANGUAGES.map((item) => (
            <Pressable
              key={item.value}
              style={[
                styles.option,
                profile.language === item.value &&
                  styles.selectedOption,
              ]}
              onPress={() =>
                update("language", item.value)
              }
            >
              <Text
                style={[
                  styles.optionText,
                  profile.language === item.value &&
                    styles.selectedText,
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Medical Information */}
      <View style={styles.card}>
        <Text style={styles.heading}>
          🩺 Medical Information
        </Text>

        {/* Allergies */}
        <Text style={styles.label}>
          ⚠️ Allergies — الحساسية
        </Text>

        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Example: Demo allergy"
          placeholderTextColor="#94A3B8"
          value={profile.allergies}
          onChangeText={(value) =>
            update("allergies", value)
          }
          multiline
          maxLength={500}
          textAlignVertical="top"
        />

        <Text style={styles.hint}>
          اكتب الحساسية المعروفة أو اتركها فارغة إذا
          لم تتوفر المعلومة. لا تفترض عدم وجود حساسية.
        </Text>

        {/* Chronic Conditions */}
        <Text style={styles.label}>
          ❤️ Chronic Conditions — الأمراض المزمنة
        </Text>

        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Enter demo medical conditions"
          placeholderTextColor="#94A3B8"
          value={profile.chronicConditions}
          onChangeText={(value) =>
            update("chronicConditions", value)
          }
          multiline
          maxLength={500}
          textAlignVertical="top"
        />

        <Text style={styles.hint}>
          أدخل الحالات الصحية المعروفة للمريض
        </Text>

        {/* Care Notes */}
        <Text style={styles.label}>
          📝 Special Care Notes — ملاحظات الرعاية
        </Text>

        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Example: Needs help walking"
          placeholderTextColor="#94A3B8"
          value={profile.careNotes}
          onChangeText={(value) =>
            update("careNotes", value)
          }
          multiline
          maxLength={500}
          textAlignVertical="top"
        />

        <Text style={styles.hint}>
          مثال: يحتاج مساعدة بالمشي أو تذكير بشرب الماء
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.heading}>Face ID</Text>
        <Text style={styles.hint}>Register, update or delete the patient's face for Yalora.</Text>
        <Pressable style={styles.saveButton} onPress={() => router.push("/face-registration")}>
          <Text style={styles.saveText}>Manage Face ID →</Text>
        </Pressable>
      </View>

      {/* Save */}
      <Pressable
        style={[
          styles.saveButton,
          saving && styles.disabled,
        ]}
        onPress={saveProfile}
        disabled={saving}
      >
        <Text style={styles.saveText}>
          {saving
            ? "Saving..."
            : "💾 Save Patient Profile"}
        </Text>
      </Pressable>

      {saved && (
        <View style={styles.successBox}>
          <Text style={styles.successText}>
            ✅ Profile Saved — تم حفظ الملف
          </Text>
        </View>
      )}

      <Pressable
        style={styles.clearButton}
        onPress={clearProfile}
      >
        <Text style={styles.clearText}>
          🗑 Clear Demo Profile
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
    paddingBottom: 90,
  },
  loading: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#FFF5F8",
  },
  title: {
    fontSize: 30,
    fontWeight: "bold",
    color: "#B54D78",
    marginTop: 25,
  },
  subtitle: {
    fontSize: 15,
    color: "#8A6073",
    marginTop: 5,
    marginBottom: 20,
  },
  demoBox: {
    backgroundColor: "#FADCE8",
    padding: 13,
    borderRadius: 12,
    marginBottom: 20,
  },
  demoText: {
    color: "#9D4167",
    fontSize: 13,
    textAlign: "center",
  },
  card: {
    backgroundColor: "#FFEBF2",
    padding: 20,
    borderRadius: 18,
    marginBottom: 20,
  },
  heading: {
    fontSize: 21,
    fontWeight: "bold",
    color: "#5D2940",
    marginBottom: 17,
  },
  label: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#5D2940",
    marginTop: 14,
    marginBottom: 9,
  },
  input: {
    backgroundColor: "#FFEBF2",
    borderColor: "#94A3B8",
    borderWidth: 1.5,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: "#5D2940",
    marginBottom: 6,
  },
  multiline: {
    minHeight: 90,
  },
  hint: {
    fontSize: 13,
    color: "#8A6073",
    lineHeight: 21,
    marginBottom: 14,
  },
  optionsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 9,
    marginBottom: 14,
  },
  option: {
    backgroundColor: "#FFF5F8",
    paddingHorizontal: 13,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#CBD5E1",
  },
  selectedOption: {
    backgroundColor: "#B54D78",
    borderColor: "#B54D78",
  },
  optionText: {
    color: "#334155",
    fontSize: 14,
    fontWeight: "500",
  },
  selectedText: {
    color: "#FFEBF2",
    fontWeight: "bold",
  },
  saveButton: {
    backgroundColor: "#B54D78",
    padding: 18,
    borderRadius: 14,
    alignItems: "center",
  },
  saveText: {
    color: "#FFEBF2",
    fontSize: 17,
    fontWeight: "bold",
  },
  disabled: {
    opacity: 0.5,
  },
  successBox: {
    backgroundColor: "#DCFCE7",
    borderRadius: 12,
    padding: 15,
    marginTop: 14,
    alignItems: "center",
  },
  successText: {
    color: "#166534",
    fontWeight: "bold",
  },
  clearButton: {
    backgroundColor: "#FEE2E2",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 18,
  },
  clearText: {
    color: "#B91C1C",
    fontWeight: "bold",
  },
});
