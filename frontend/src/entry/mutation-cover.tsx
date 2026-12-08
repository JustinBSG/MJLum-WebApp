import { useSyncExternalStore } from "react";
import { ActivityIndicator, Modal, StyleSheet, View } from "react-native";
import { GlassSurface } from "../components/glass-surface";
import { Action, palette } from "../components/table-ui";
import { ThemedText } from "../components/themed-text";
import {
  mutationState,
  subscribeMutations,
  dismissMutation,
} from "./mutations";
import { bindScorekeeper } from "./bind-room";

export function MutationCover() {
  const state = useSyncExternalStore(
    subscribeMutations,
    mutationState,
    mutationState,
  );
  return (
    <>
      {state.phase === "success" ? (
        <View pointerEvents="none" style={styles.toastWrap}>
          <GlassSurface tintColor={palette.positiveTint} style={styles.toast}>
            <ThemedText accessibilityLiveRegion="polite" style={styles.toastText}>
              {state.message}
            </ThemedText>
          </GlassSurface>
        </View>
      ) : null}
      <Modal
        visible={state.phase === "saving" || state.phase === "error"}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (state.phase === "error") dismissMutation();
        }}
      >
        <View style={styles.overlay}>
          <View style={styles.dialog}>
            {state.phase === "saving" ? (
              <ActivityIndicator color={palette.muted} />
            ) : null}
            <ThemedText
              accessibilityLiveRegion="polite"
              style={{
                textAlign: "center",
                color:
                  state.phase === "error" ? palette.negative : palette.ink,
              }}
            >
              {state.message}
            </ThemedText>
            {state.phase === "error" ? (
              <View style={styles.actions}>
                <Action
                  label="重新讀取"
                  primary
                  onPress={async () => {
                    await bindScorekeeper();
                    dismissMutation();
                  }}
                  style={{ flex: 1 }}
                />
                <Action
                  label="關閉"
                  onPress={dismissMutation}
                  style={{ flex: 1 }}
                />
              </View>
            ) : null}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  toastWrap: {
    position: "absolute",
    top: 12,
    left: 16,
    right: 16,
    alignItems: "center",
  },
  toast: {
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  toastText: {
    color: palette.positive,
    fontWeight: "600",
    fontSize: 15,
  },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  dialog: {
    width: "100%",
    maxWidth: 440,
    padding: 24,
    gap: 18,
    borderRadius: 28,
    borderCurve: "continuous",
    backgroundColor: palette.surface,
    boxShadow: "0 20px 50px rgba(0, 0, 0, 0.18)",
    alignItems: "center",
  },
  actions: {
    flexDirection: "row",
    gap: 12,
    alignSelf: "stretch",
  },
});
