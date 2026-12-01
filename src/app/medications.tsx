
import { useEffect, useState } from "react";

import {
    ActivityIndicator,
    Alert,
    Keyboard,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";

import DateTimePicker from "@react-native-community/datetimepicker";

// Medication data structure
type Medication = {
  id: string;
  name: string;
  form: string;
  dose: string;
  times: string[];
  notes: string;
};

const STORAGE_KEY = "demo_medications";

const MEDICATION_FORMS = [
  { name: "حبوب", en: "Tablets" },
  { name: "شراب", en: "Syrup" },
  { name: "قطرات", en: "Drops" },
  { name: "كبسولات", en: "Capsules" },
  { name: "أخرى", en: "Other" },
];

// Convert Date to HH:MM
function formatTime(date: Date) {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");

  return `${hours}:${minutes}`;
}

// Display time in Arabic
function displayTime(value: string) {
  const [hours, minutes] = value.split(":").map(Number);

  const period = hours >= 12 ? "مساءً" : "صباحًا";
  const hour12 = hours % 12 || 12;

  return `${hour12}:${String(minutes).padStart(2, "0")} ${period}`;
}

export default function MedicationsScreen() {
  const [medications, setMedications] = useState<Medication[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form fields
  const [name, setName] = useState("");
  const [form, setForm] = useState("حبوب");
  const [dose, setDose] = useState("");
  const [notes, setNotes] = useState("");

  // Time fields
  const [times, setTimes] = useState<string[]>([]);
  const [selectedTime, setSelectedTime] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);

  // Edit mode
  const [editingId, setEditingId] = useState<string | null>(null);

  // Load saved medications
  useEffect(() => {
    async function loadMedications() {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);

        if (saved) {
          const parsed = JSON.parse(saved);

          if (Array.isArray(parsed)) {
            setMedications(parsed);
          }
        }
      } catch {
        Alert.alert(
          "Error",
          "Could not load medications."
        );
      } finally {
        setLoaded(true);
      }
    }

    loadMedications();
  }, []);

  // Save locally
  async function persist(updated: Medication[]) {
    try {
      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(updated)
      );

      setMedications(updated);
      return true;
    } catch {
      Alert.alert(
        "Error",
        "Could not save medications."
      );
      return false;
    }
  }

  // Clear medication form
  function clearForm() {
    setName("");
    setForm("حبوب");
    setDose("");
    setNotes("");
    setTimes([]);
    setSelectedTime(new Date());
    setShowPicker(false);
    setEditingId(null);

    Keyboard.dismiss();
  }

  // Open time picker and hide keyboard
  function openTimePicker() {
    Keyboard.dismiss();
    setShowPicker(true);
  }

  // Add selected time
  function addTime() {
    Keyboard.dismiss();

    const value = formatTime(selectedTime);

    if (times.includes(value)) {
      Alert.alert(
        "Duplicate Time",
        "هذا الموعد مضاف بالفعل."
      );
      return;
    }

    setTimes([...times, value].sort());
    setShowPicker(false);
  }

  // Remove selected time
  function removeTime(value: string) {
    setTimes(times.filter((t) => t !== value));
  }

  // Add or update medication
  async function saveMedication() {
    if (!loaded || saving) return;

    Keyboard.dismiss();

    if (!name.trim()) {
      Alert.alert(
        "Missing Name",
        "يرجى إدخال اسم الدواء."
      );
      return;
    }

    if (times.length === 0) {
      Alert.alert(
        "Missing Time",
        "يرجى إضافة موعد واحد على الأقل للدواء."
      );
      return;
    }

    const medication: Medication = {
      id:
        editingId ??
        `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      name: name.trim(),
      form,
      dose: dose.trim(),
      times: [...times].sort(),
      notes: notes.trim(),
    };

    const updated = editingId
      ? medications.map((item) =>
          item.id === editingId ? medication : item
        )
      : [...medications, medication];

    setSaving(true);

    const success = await persist(updated);

    setSaving(false);

    if (success) {
      clearForm();

      Alert.alert(
        "Success",
        "تم حفظ الدواء ومواعيده بنجاح!"
      );
    }
  }

  // Edit medication
  function editMedication(medication: Medication) {
    Keyboard.dismiss();

    setEditingId(medication.id);
    setName(medication.name);
    setForm(medication.form);
    setDose(medication.dose);
    setNotes(medication.notes);
    setTimes([...medication.times]);
    setSelectedTime(new Date());
    setShowPicker(false);

    Alert.alert(
      "Edit Medication",
      "تم تحميل بيانات الدواء. ارجعي لأعلى الصفحة لتعديلها."
    );
  }

  // Delete medication
  function deleteMedication(id: string) {
    Alert.alert(
      "Delete Medication",
      "هل أنت متأكد من حذف هذا الدواء ومواعيده؟",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            if (saving) return;

            setSaving(true);

            const success = await persist(
              medications.filter((item) => item.id !== id)
            );

            setSaving(false);

            if (success && editingId === id) {
              clearForm();
            }
          },
        },
      ]
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    >
      {/* Header */}
      <Text style={styles.title}>
        💊 Medications
      </Text>

      <Text style={styles.subtitle}>
        Manage Medication Schedules
      </Text>

      {/* Add / Edit Form */}
      <View style={styles.card}>
        <Text style={styles.heading}>
          {editingId
            ? "✏️ Edit Medication"
            : "➕ Add New Medication"}
        </Text>

        {/* Medication Name */}
        <Text style={styles.label}>
          💊 Medication Name — اسم الدواء *
        </Text>

        <TextInput
          style={styles.input}
          placeholder="مثال: اسم الدواء الموجود بالوصفة"
          placeholderTextColor="#94A3B8"
          value={name}
          onChangeText={setName}
          maxLength={100}
        />

        <Text style={styles.hint}>
          أدخل اسم الدواء كما هو مكتوب في الوصفة الطبية
        </Text>

        {/* Medication Type */}
        <Text style={styles.label}>
          🧪 Medication Type — نوع الدواء
        </Text>

        <Text style={styles.hint}>
          اختار نوع الدواء من الخيارات التالية:
        </Text>

        <View style={styles.optionsContainer}>
          {MEDICATION_FORMS.map((item) => (
            <Pressable
              key={item.en}
              style={[
                styles.optionButton,
                form === item.name && styles.selectedOption,
              ]}
              onPress={() => {
                Keyboard.dismiss();
                setForm(item.name);
              }}
            >
              <Text
                style={[
                  styles.optionText,
                  form === item.name &&
                    styles.selectedOptionText,
                ]}
              >
                {item.name} / {item.en}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Prescribed Dose */}
        <Text style={styles.label}>
          📋 Prescribed Dose — الجرعة الموصوفة
        </Text>

        <TextInput
          style={styles.input}
          placeholder="مثال: حسب الوصفة الطبية"
          placeholderTextColor="#94A3B8"
          value={dose}
          onChangeText={setDose}
          maxLength={80}
        />

        <Text style={styles.hint}>
          أدخل الجرعة حسب تعليمات الطبيب فقط
        </Text>

        {/* Medication Times */}
        <Text style={styles.label}>
          ⏰ Medication Times — مواعيد الدواء *
        </Text>

        <Text style={styles.hint}>
          يمكنك إضافة أكثر من موعد لنفس الدواء خلال اليوم
        </Text>

        {/* Choose Time Button */}
        <Pressable
          style={styles.timePickerButton}
          onPress={openTimePicker}
        >
          <Text style={styles.timePickerButtonText}>
            🕒 Choose Time — اختار الساعة
          </Text>
        </Pressable>

        {/* Fixed iPhone Time Picker */}
        {showPicker && (
          <View style={styles.pickerContainer}>
            <Text style={styles.pickerTitle}>
              ⏰ Select Medication Time
            </Text>

            <DateTimePicker
              value={selectedTime}
              mode="time"
              display={
                Platform.OS === "ios"
                  ? "spinner"
                  : "default"
              }
              themeVariant="light"
              textColor="#5D2940"
              is24Hour={false}
              style={styles.nativePicker}
              onChange={(event, date) => {
                if (Platform.OS === "android") {
                  setShowPicker(false);

                  if (event.type === "set" && date) {
                    setSelectedTime(date);
                  }
                } else if (date) {
                  setSelectedTime(date);
                }
              }}
            />

            {Platform.OS === "ios" && (
              <Pressable
                style={styles.doneButton}
                onPress={() => setShowPicker(false)}
              >
                <Text style={styles.doneText}>
                  Done — تم
                </Text>
              </Pressable>
            )}
          </View>
        )}

        {/* Selected Time */}
        <View style={styles.currentTimeBox}>
          <Text style={styles.selectedTimeText}>
            Selected Time:
          </Text>

          <Text style={styles.selectedTimeValue}>
            {displayTime(formatTime(selectedTime))}
          </Text>
        </View>

        {/* Add Selected Time */}
        <Pressable
          style={styles.addTimeButton}
          onPress={addTime}
        >
          <Text style={styles.addTimeButtonText}>
            + Add Selected Time — إضافة الموعد
          </Text>
        </Pressable>

        {/* Added Times */}
        <Text style={styles.smallHeading}>
          Added Times — المواعيد المضافة
        </Text>

        {times.length === 0 ? (
          <Text style={styles.emptyTimeText}>
            لم تتم إضافة أي موعد بعد
          </Text>
        ) : (
          times.map((time) => (
            <View key={time} style={styles.timeRow}>
              <Text style={styles.timeText}>
                ⏰ {displayTime(time)}
              </Text>

              <Pressable
                onPress={() => removeTime(time)}
                style={styles.removeTimeButton}
              >
                <Text style={styles.removeTimeText}>
                  ✕ Remove
                </Text>
              </Pressable>
            </View>
          ))
        )}

        {/* Notes */}
        <Text style={styles.label}>
          📝 Notes — ملاحظات إضافية
        </Text>

        <TextInput
          style={[styles.input, styles.notesInput]}
          placeholder="تعليمات الوصفة أو ملاحظات للمريض"
          placeholderTextColor="#94A3B8"
          value={notes}
          onChangeText={setNotes}
          multiline
          maxLength={300}
          textAlignVertical="top"
        />

        {/* Save Button */}
        <Pressable
          style={[
            styles.saveButton,
            (!loaded || saving) && styles.disabledButton,
          ]}
          onPress={saveMedication}
          disabled={!loaded || saving}
        >
          <Text style={styles.saveButtonText}>
            {saving
              ? "Saving..."
              : editingId
                ? "Save Changes"
                : "+ Save Medication"}
          </Text>
        </Pressable>

        {/* Cancel Editing */}
        {editingId && (
          <Pressable
            style={styles.cancelButton}
            onPress={clearForm}
          >
            <Text style={styles.cancelText}>
              Cancel Editing
            </Text>
          </Pressable>
        )}
      </View>

      {/* Saved Medications */}
      <Text style={styles.sectionHeading}>
        📋 Saved Medications ({medications.length})
      </Text>

      {!loaded ? (
        <ActivityIndicator
          size="large"
          color="#B54D78"
        />
      ) : medications.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyIcon}>
            💊
          </Text>

          <Text style={styles.emptyTitle}>
            No Medications Added
          </Text>

          <Text style={styles.hint}>
            أضف أول دواء ومواعيده من النموذج بالأعلى
          </Text>
        </View>
      ) : (
        medications.map((medication) => (
          <View
            key={medication.id}
            style={styles.medicationCard}
          >
            <Text style={styles.medicationName}>
              💊 {medication.name}
            </Text>

            <Text style={styles.detail}>
              Type: {medication.form}
            </Text>

            {!!medication.dose && (
              <Text style={styles.detail}>
                Dose: {medication.dose}
              </Text>
            )}

            <Text style={styles.timesTitle}>
              ⏰ Daily Schedule
            </Text>

            {medication.times.map((time) => (
              <View key={time} style={styles.savedTime}>
                <Text style={styles.savedTimeText}>
                  {displayTime(time)}
                </Text>
              </View>
            ))}

            {!!medication.notes && (
              <Text style={styles.notesText}>
                📝 {medication.notes}
              </Text>
            )}

            {/* Edit / Delete */}
            <View style={styles.actions}>
              <Pressable
                style={styles.editButton}
                onPress={() => editMedication(medication)}
              >
                <Text style={styles.editText}>
                  ✏️ Edit
                </Text>
              </Pressable>

              <Pressable
                style={styles.deleteButton}
                onPress={() => deleteMedication(medication.id)}
              >
                <Text style={styles.deleteText}>
                  🗑 Delete
                </Text>
              </Pressable>
            </View>
          </View>
        ))
      )}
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
    paddingBottom: 80,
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
    marginBottom: 25,
  },

  card: {
    backgroundColor: "#FFEBF2",
    padding: 20,
    borderRadius: 18,
    marginBottom: 25,
  },

  heading: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#5D2940",
    marginBottom: 20,
  },

  label: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#5D2940",
    marginTop: 16,
    marginBottom: 10,
  },

  input: {
    backgroundColor: "#FFEBF2",
    borderWidth: 1.5,
    borderColor: "#94A3B8",
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: "#5D2940",
    marginBottom: 6,
  },

  hint: {
    fontSize: 13,
    color: "#8A6073",
    marginBottom: 15,
    lineHeight: 21,
  },

  optionsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 12,
  },

  optionButton: {
    backgroundColor: "#FFF5F8",
    borderColor: "#CBD5E1",
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },

  selectedOption: {
    backgroundColor: "#B54D78",
    borderColor: "#B54D78",
  },

  optionText: {
    color: "#334155",
    fontSize: 14,
  },

  selectedOptionText: {
    color: "#FFEBF2",
    fontWeight: "bold",
  },

  timePickerButton: {
    backgroundColor: "#FADCE8",
    padding: 15,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 12,
  },

  timePickerButtonText: {
    color: "#B54D78",
    fontSize: 16,
    fontWeight: "bold",
  },

  // FIXED TIME PICKER
  pickerContainer: {
    backgroundColor: "#FFEBF2",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 16,
    padding: 12,
    marginBottom: 15,
    alignItems: "center",
  },

  pickerTitle: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#5D2940",
    marginBottom: 10,
  },

  nativePicker: {
    width: "100%",
    height: 200,
    backgroundColor: "#FFEBF2",
  },

  doneButton: {
    backgroundColor: "#FADCE8",
    paddingHorizontal: 40,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 10,
  },

  doneText: {
    color: "#9D4167",
    fontWeight: "bold",
    fontSize: 16,
  },

  currentTimeBox: {
    backgroundColor: "#FFF5F8",
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
    alignItems: "center",
  },

  selectedTimeText: {
    color: "#8A6073",
    fontSize: 14,
  },

  selectedTimeValue: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#5D2940",
    marginTop: 6,
  },

  addTimeButton: {
    backgroundColor: "#0F766E",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
  },

  addTimeButtonText: {
    color: "#FFEBF2",
    fontWeight: "bold",
    fontSize: 15,
  },

  smallHeading: {
    fontSize: 16,
    color: "#334155",
    fontWeight: "bold",
    marginTop: 20,
    marginBottom: 10,
  },

  emptyTimeText: {
    color: "#94A3B8",
    marginBottom: 14,
  },

  timeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 12,
    borderRadius: 10,
    backgroundColor: "#F0FDF4",
    marginBottom: 8,
  },

  timeText: {
    fontSize: 15,
    color: "#166534",
    fontWeight: "bold",
  },

  removeTimeButton: {
    padding: 6,
  },

  removeTimeText: {
    color: "#DC2626",
    fontWeight: "bold",
  },

  notesInput: {
    minHeight: 90,
  },

  saveButton: {
    backgroundColor: "#B54D78",
    padding: 17,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 12,
  },

  disabledButton: {
    opacity: 0.5,
  },

  saveButtonText: {
    color: "#FFEBF2",
    fontSize: 17,
    fontWeight: "bold",
  },

  cancelButton: {
    padding: 15,
    alignItems: "center",
  },

  cancelText: {
    color: "#8A6073",
    fontWeight: "bold",
  },

  sectionHeading: {
    fontSize: 21,
    fontWeight: "bold",
    color: "#5D2940",
    marginBottom: 16,
  },

  emptyCard: {
    backgroundColor: "#FFEBF2",
    padding: 30,
    borderRadius: 16,
    alignItems: "center",
  },

  emptyIcon: {
    fontSize: 44,
  },

  emptyTitle: {
    fontSize: 17,
    fontWeight: "bold",
    marginVertical: 12,
    color: "#5D2940",
  },

  medicationCard: {
    backgroundColor: "#FFEBF2",
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
  },

  medicationName: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#5D2940",
    marginBottom: 12,
  },

  detail: {
    fontSize: 15,
    color: "#75465B",
    marginBottom: 8,
  },

  timesTitle: {
    fontWeight: "bold",
    fontSize: 15,
    marginTop: 8,
    marginBottom: 10,
    color: "#334155",
  },

  savedTime: {
    padding: 10,
    backgroundColor: "#FADCE8",
    borderRadius: 9,
    marginBottom: 7,
  },

  savedTimeText: {
    color: "#9D4167",
    fontWeight: "bold",
  },

  notesText: {
    color: "#8A6073",
    marginTop: 12,
  },

  actions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 20,
  },

  editButton: {
    flex: 1,
    backgroundColor: "#FADCE8",
    padding: 13,
    borderRadius: 10,
    alignItems: "center",
  },

  editText: {
    color: "#9D4167",
    fontWeight: "bold",
  },

  deleteButton: {
    flex: 1,
    backgroundColor: "#FEE2E2",
    padding: 13,
    borderRadius: 10,
    alignItems: "center",
  },

  deleteText: {
    color: "#DC2626",
    fontWeight: "bold",
  },
});
