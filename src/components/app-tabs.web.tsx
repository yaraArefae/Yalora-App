
import {
  TabList,
  TabListProps,
  Tabs,
  TabSlot,
  TabTrigger,
  TabTriggerSlotProps,
} from "expo-router/ui";

import {
  Pressable,
  StyleSheet,
  View,
} from "react-native";

import {
  MaxContentWidth,
  Spacing,
} from "@/constants/theme";

import { ThemedText } from "./themed-text";
import { ThemedView } from "./themed-view";

export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ flex: 1, marginTop: 85 }} />

      <TabList asChild>
        <CustomTabList>

          <TabTrigger name="home" href="/" asChild>
            <TabButton>Home</TabButton>
          </TabTrigger>

          <TabTrigger name="explore" href="/explore" asChild>
            <TabButton>Contacts</TabButton>
          </TabTrigger>

          <TabTrigger
            name="medications"
            href="/medications"
            asChild
          >
            <TabButton>Medications</TabButton>
          </TabTrigger>

          <TabTrigger
            name="patient-profile"
            href="/patient-profile"
            asChild
          >
            <TabButton>Profile</TabButton>
          </TabTrigger>

          <TabTrigger
            name="notifications"
            href="/notifications"
            asChild
          >
            <TabButton>Alerts</TabButton>
          </TabTrigger>

          <TabTrigger
            name="face-registration"
            href="/face-registration"
            asChild
          >
            <TabButton>Face ID</TabButton>
          </TabTrigger>

        </CustomTabList>
      </TabList>
    </Tabs>
  );
}

export function TabButton({
  children,
  isFocused,
  ref: _ref,
  ...props
}: TabTriggerSlotProps) {
  return (
    <Pressable
      {...props}
      style={({ pressed }) => [
        pressed && styles.pressed,
      ]}
    >
      <ThemedView
        type={
          isFocused
            ? "backgroundSelected"
            : "backgroundElement"
        }
        style={styles.tabButtonView}
      >
        <ThemedText
          type="small"
          style={{
            color: isFocused ? "#880E4F" : "#9D4167",
            fontWeight: isFocused ? "bold" : "500",
          }}
        >
          {children}
        </ThemedText>
      </ThemedView>
    </Pressable>
  );
}

export function CustomTabList(props: TabListProps) {
  return (
    <View {...props} style={styles.tabListContainer}>
      <View style={styles.innerContainer}>

        <ThemedText
          type="smallBold"
          style={styles.brandText}
        >
          Yalora
        </ThemedText>

        {props.children}

      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tabListContainer: {
    position: "absolute",
    top: 0,
    width: "100%",
    padding: Spacing.three,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    zIndex: 100,
  },

  innerContainer: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 25,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    flexWrap: "wrap",
    flexGrow: 1,
    gap: 8,
    maxWidth: MaxContentWidth,
    backgroundColor: "#FFEBF2",
    borderWidth: 1,
    borderColor: "#F5C2D7",
  },

  brandText: {
    marginRight: "auto",
    color: "#9D4167",
    fontWeight: "bold",
    fontSize: 18,
  },

  pressed: {
    opacity: 0.7,
  },

  tabButtonView: {
    paddingVertical: 8,
    paddingHorizontal: 13,
    borderRadius: 14,
  },
});
