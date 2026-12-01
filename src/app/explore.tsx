
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";

// Contact data structure
type Contact = {
  id: string;
  name: string;
  relation: string;
  phone: string;
  emergency: boolean;
};

const STORAGE_KEY = "demo_contacts";

// Relationship choices
const RELATIONS = [
  { ar: "ابن", en: "Son" },
  { ar: "ابنة", en: "Daughter" },
  { ar: "زوج", en: "Husband" },
  { ar: "زوجة", en: "Wife" },
  { ar: "أب", en: "Father" },
  { ar: "أم", en: "Mother" },
  { ar: "أخ", en: "Brother" },
  { ar: "أخت", en: "Sister" },
  { ar: "صديق", en: "Friend" },
  { ar: "آخر", en: "Other" },
];

export default function ContactsScreen() {
  const [contacts, setContacts] = useState<Contact[]>([]);

  const [name, setName] = useState("");
  const [relation, setRelation] = useState("");
  const [otherRelation, setOtherRelation] = useState("");
  const [phone, setPhone] = useState("");
  const [emergency, setEmergency] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(
    null
  );

  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);

  // Load saved contacts
  useEffect(() => {
    async function loadContacts() {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);

        if (saved) {
          const parsed = JSON.parse(saved);

          if (Array.isArray(parsed)) {
            setContacts(parsed);
          }
        }
      } catch {
        Alert.alert(
          "Error",
          "Could not load saved contacts."
        );
      } finally {
        setLoaded(true);
      }
    }

    loadContacts();
  }, []);

  // Save contacts to phone storage
  async function persist(updated: Contact[]) {
    try {
      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(updated)
      );

      setContacts(updated);
      return true;
    } catch {
      Alert.alert(
        "Error",
        "Could not save contact information."
      );
      return false;
    }
  }

  // Clear form
  function clearForm() {
    setName("");
    setRelation("");
    setOtherRelation("");
    setPhone("");
    setEmergency(false);
    setEditingId(null);
  }

  // Add or edit contact
  async function saveContact() {
    if (!loaded || saving) return;

    // Validate name
    if (!name.trim()) {
      Alert.alert(
        "Missing Name",
        "Please enter the contact's full name."
      );
      return;
    }

    // Validate relationship
    if (!relation) {
      Alert.alert(
        "Missing Relationship",
        "Please select a relationship."
      );
      return;
    }

    // Validate Other relationship
    if (relation === "آخر" && !otherRelation.trim()) {
      Alert.alert(
        "Missing Relationship",
        "Please specify the relationship.\nيرجى تحديد صلة القرابة."
      );
      return;
    }

    // Determine final relationship
    const finalRelation =
      relation === "آخر"
        ? otherRelation.trim()
        : relation;

    // Validate phone number
    const cleanedPhone = phone.replace(/[\s()-]/g, "");

    if (!/^\+[1-9]\d{7,14}$/.test(cleanedPhone)) {
      Alert.alert(
        "Invalid Phone Number",
        "Enter a valid international number, e.g. +97059XXXXXXXX."
      );
      return;
    }

    // Prevent duplicate numbers
    if (
      contacts.some(
        (c) =>
          c.phone.replace(/[\s()-]/g, "") === cleanedPhone &&
          c.id !== editingId
      )
    ) {
      Alert.alert(
        "Duplicate Number",
        "This phone number is already saved."
      );
      return;
    }

    // Create contact
    const newContact: Contact = {
      id:
        editingId ??
        `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      name: name.trim(),
      relation: finalRelation,
      phone: cleanedPhone,
      emergency,
    };

    const updated = editingId
      ? contacts.map((c) =>
          c.id === editingId ? newContact : c
        )
      : [...contacts, newContact];

    setSaving(true);

    const success = await persist(updated);

    setSaving(false);

    if (success) {
      clearForm();

      Alert.alert(
        "Success",
        "Contact saved successfully!"
      );
    }
  }

  // Edit existing contact
  function editContact(contact: Contact) {
    setEditingId(contact.id);
    setName(contact.name);
    setPhone(contact.phone);
    setEmergency(contact.emergency);

    // Check if saved relationship is predefined
    const isKnownRelation = RELATIONS.some(
      (item) =>
        item.ar === contact.relation &&
        item.ar !== "آخر"
    );

    if (isKnownRelation) {
      setRelation(contact.relation);
      setOtherRelation("");
    } else {
      // Custom relationships use Other
      setRelation("آخر");
      setOtherRelation(
        contact.relation === "آخر"
          ? ""
          : contact.relation
      );
    }
  }

  // Delete contact
  function deleteContact(id: string) {
    Alert.alert(
      "Delete Contact",
      "Are you sure you want to delete this contact?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            const success = await persist(
              contacts.filter((c) => c.id !== id)
            );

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
    >
      {/* Header */}
      <Text style={styles.title}>
        📞 Contacts
      </Text>

      <Text style={styles.subtitle}>
        Manage Family & Emergency Contacts
      </Text>

      {/* Add / Edit Contact Form */}
      <View style={styles.card}>
        <Text style={styles.heading}>
          {editingId
            ? "✏️ Edit Contact"
            : "➕ Add New Contact"}
        </Text>

        {/* Full Name */}
        <Text style={styles.label}>
          👤 Full Name — اسم الشخص *
        </Text>

        <TextInput
          style={styles.input}
          placeholder="مثال: أحمد محمد"
          placeholderTextColor="#94A3B8"
          value={name}
          onChangeText={setName}
          maxLength={80}
        />

        <Text style={styles.hint}>
          اكتب الاسم الكامل للشخص الذي تريد إضافته
        </Text>

        {/* Relationship */}
        <Text style={styles.label}>
          👨‍👩‍👧 Relationship — صلة القرابة *
        </Text>

        <Text style={styles.hint}>
          اختار علاقة الشخص بالمريض من الخيارات التالية:
        </Text>

        <View style={styles.relationContainer}>
          {RELATIONS.map((item) => (
            <Pressable
              key={item.en}
              style={[
                styles.relationButton,
                relation === item.ar &&
                  styles.selectedRelation,
              ]}
              onPress={() => {
                setRelation(item.ar);

                if (item.ar !== "آخر") {
                  setOtherRelation("");
                }
              }}
            >
              <Text
                style={[
                  styles.relationText,
                  relation === item.ar &&
                    styles.selectedRelationText,
                ]}
              >
                {item.ar} / {item.en}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Other Relationship Input */}
        {relation === "آخر" && (
          <View style={styles.otherRelationBox}>
            <Text style={styles.label}>
              ✍️ Specify Relationship — صلة القرابة *
            </Text>

            <TextInput
              style={styles.input}
              placeholder="مثال: حفيد، جار، ممرضة..."
              placeholderTextColor="#94A3B8"
              value={otherRelation}
              onChangeText={setOtherRelation}
              maxLength={60}
            />

            <Text style={styles.hint}>
              اكتب علاقة هذا الشخص بالمريض بالتحديد
            </Text>
          </View>
        )}

        {/* Phone Number */}
        <Text style={styles.label}>
          📱 Phone Number — رقم الهاتف *
        </Text>

        <TextInput
          style={styles.input}
          placeholder="+97059XXXXXXXX"
          placeholderTextColor="#94A3B8"
          keyboardType="phone-pad"
          value={phone}
          onChangeText={setPhone}
          maxLength={20}
        />

        <Text style={styles.hint}>
          اكتب رقم الهاتف مع رمز الدولة، مثل +970
        </Text>

        {/* Emergency Contact */}
        <View style={styles.emergencyBox}>
          <View style={styles.emergencyInfo}>
            <Text style={styles.emergencyTitle}>
              🚨 Emergency Contact
            </Text>

            <Text style={styles.emergencyDescription}>
              هل هذا الشخص من جهات اتصال الطوارئ؟
            </Text>
          </View>

          <Switch
            value={emergency}
            onValueChange={setEmergency}
            trackColor={{
              false: "#CBD5E1",
              true: "#93C5FD",
            }}
            thumbColor={
              emergency ? "#B54D78" : "#FFF5F8"
            }
          />
        </View>

        {/* Save Button */}
        <Pressable
          style={[
            styles.saveButton,
            (!loaded || saving) && styles.disabledButton,
          ]}
          onPress={saveContact}
          disabled={!loaded || saving}
        >
          <Text style={styles.saveButtonText}>
            {saving
              ? "Saving..."
              : editingId
                ? "Save Changes"
                : "+ Save Contact"}
          </Text>
        </Pressable>

        {/* Cancel Edit */}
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

      {/* Saved Contacts */}
      <Text style={styles.sectionHeading}>
        📋 Saved Contacts ({contacts.length})
      </Text>

      {!loaded ? (
        <ActivityIndicator
          size="large"
          color="#B54D78"
        />
      ) : contacts.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyIcon}>📭</Text>

          <Text style={styles.emptyText}>
            No contacts added yet
          </Text>

          <Text style={styles.emptyDescription}>
            أضف أول جهة اتصال باستخدام النموذج بالأعلى
          </Text>
        </View>
      ) : (
        contacts.map((contact) => (
          <View
            key={contact.id}
            style={styles.contactCard}
          >
            <Text style={styles.contactName}>
              👤 {contact.name}
            </Text>

            <Text style={styles.contactDetail}>
              👨‍👩‍👧 {contact.relation}
            </Text>

            <Text style={styles.contactDetail}>
              📱 {contact.phone}
            </Text>

            {contact.emergency && (
              <View style={styles.emergencyBadge}>
                <Text style={styles.emergencyBadgeText}>
                  🚨 Emergency Contact
                </Text>
              </View>
            )}

            <View style={styles.actions}>
              {/* Edit */}
              <Pressable
                style={styles.editButton}
                onPress={() => editContact(contact)}
              >
                <Text style={styles.editText}>
                  ✏️ Edit
                </Text>
              </Pressable>

              {/* Delete */}
              <Pressable
                style={styles.deleteButton}
                onPress={() => deleteContact(contact.id)}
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

// Styles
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
    marginTop: 14,
    marginBottom: 10,
  },

  input: {
    backgroundColor: "#FFEBF2",
    borderWidth: 1.5,
    borderColor: "#94A3B8",
    borderRadius: 12,
    padding: 15,
    fontSize: 16,
    color: "#5D2940",
    marginBottom: 6,
  },

  hint: {
    fontSize: 13,
    color: "#8A6073",
    marginBottom: 14,
    lineHeight: 21,
  },

  relationContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 20,
  },

  relationButton: {
    backgroundColor: "#FFF5F8",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    paddingVertical: 11,
    paddingHorizontal: 13,
    borderRadius: 10,
  },

  selectedRelation: {
    backgroundColor: "#B54D78",
    borderColor: "#B54D78",
  },

  relationText: {
    color: "#334155",
    fontSize: 14,
  },

  selectedRelationText: {
    color: "#FFEBF2",
    fontWeight: "bold",
  },

  // Other relationship field
  otherRelationBox: {
    backgroundColor: "#FFEBF2",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    padding: 14,
    borderRadius: 12,
    marginBottom: 15,
  },

  emergencyBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFF7ED",
    padding: 15,
    borderRadius: 12,
    marginTop: 10,
    marginBottom: 25,
  },

  emergencyInfo: {
    flex: 1,
    paddingRight: 10,
  },

  emergencyTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#9A3412",
  },

  emergencyDescription: {
    fontSize: 13,
    color: "#9A3412",
    marginTop: 5,
  },

  saveButton: {
    backgroundColor: "#B54D78",
    padding: 17,
    borderRadius: 12,
    alignItems: "center",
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
    fontSize: 22,
    fontWeight: "bold",
    color: "#5D2940",
    marginBottom: 15,
  },

  emptyCard: {
    backgroundColor: "#FFEBF2",
    borderRadius: 16,
    padding: 30,
    alignItems: "center",
  },

  emptyIcon: {
    fontSize: 45,
    marginBottom: 12,
  },

  emptyText: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#334155",
  },

  emptyDescription: {
    fontSize: 13,
    color: "#8A6073",
    textAlign: "center",
    marginTop: 8,
  },

  contactCard: {
    backgroundColor: "#FFEBF2",
    padding: 20,
    borderRadius: 16,
    marginBottom: 15,
  },

  contactName: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#5D2940",
    marginBottom: 12,
  },

  contactDetail: {
    fontSize: 16,
    color: "#75465B",
    marginBottom: 9,
  },

  emergencyBadge: {
    backgroundColor: "#FEE2E2",
    padding: 9,
    borderRadius: 8,
    alignSelf: "flex-start",
    marginTop: 8,
  },

  emergencyBadgeText: {
    color: "#B91C1C",
    fontWeight: "bold",
    fontSize: 13,
  },

  actions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 20,
    gap: 12,
  },

  editButton: {
    backgroundColor: "#FADCE8",
    padding: 12,
    borderRadius: 10,
    flex: 1,
    alignItems: "center",
  },

  editText: {
    color: "#9D4167",
    fontWeight: "bold",
  },

  deleteButton: {
    backgroundColor: "#FEE2E2",
    padding: 12,
    borderRadius: 10,
    flex: 1,
    alignItems: "center",
  },

  deleteText: {
    color: "#DC2626",
    fontWeight: "bold",
  },
});
