import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type ReactNode,
} from "react";
import { router, usePathname } from "expo-router";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Action, GroupedCard, palette } from "../components/table-ui";
import { ThemedText } from "../components/themed-text";
import { bindScorekeeper, startRoomSync } from "./bind-room";
import { currentRoom, subscribeRoom } from "./current-room";
import { boundRoom, subscribeBinding, bindingRevision } from "../cloud-binding";
import { currentAccount, subscribeAccount } from "./account";
import { enterRoom, roomToReopen } from "./reopen";

export function RoomGate({ children }: { children: ReactNode }) {
  const path = usePathname();
  const room = useSyncExternalStore(subscribeRoom, currentRoom, currentRoom);
  const account = useSyncExternalStore(
    subscribeAccount,
    currentAccount,
    currentAccount,
  );
  useSyncExternalStore(subscribeBinding, bindingRevision, bindingRevision);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const required =
    path !== "/" && path !== "/settings" && !path.startsWith("/join/");
  useEffect(() => {
    if (!required) return;
    if (!room) {
      const current = currentAccount();
      const last = current && roomToReopen(current.userId, Date.now());
      if (last) enterRoom(current.userId, last);
      else router.replace("/");
      return;
    }
    let live = true;
    let stop = () => {};
    void bindScorekeeper()
      .then(() => {
        if (live) stop = startRoomSync();
      })
      .catch((reason: unknown) => {
        if (live)
          setError(
            reason instanceof Error ? reason.message : "未能連接牌局室。",
          );
      });
    return () => {
      live = false;
      stop();
    };
  }, [room, required, attempt, account?.accessToken]);
  if (!required) return children;
  if (!room || !boundRoom())
    return (
      <View style={styles.screen}>
        <GroupedCard style={styles.card}>
          {!error ? <ActivityIndicator color={palette.muted} /> : null}
          <ThemedText
            style={{
              textAlign: "center",
              color: error ? palette.negative : palette.muted,
            }}
          >
            {error || "正在開啟牌局室…"}
          </ThemedText>
          <View style={styles.actions}>
            <Action
              label="重試"
              primary
              onPress={() => {
                setError("");
                setAttempt((n) => n + 1);
              }}
              style={{ flex: 1 }}
            />
            <Action
              label="返回牌局室"
              onPress={() => router.replace("/")}
              style={{ flex: 1 }}
            />
          </View>
        </GroupedCard>
      </View>
    );
  return children;
}

export function withRoom(Screen: ComponentType) {
  return function AuthorizedRoomScreen() {
    return (
      <RoomGate>
        <Screen />
      </RoomGate>
    );
  };
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.background,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  card: {
    width: "100%",
    maxWidth: 440,
    padding: 24,
    gap: 16,
    borderRadius: 26,
    alignItems: "center",
  },
  actions: {
    flexDirection: "row",
    gap: 12,
    alignSelf: "stretch",
  },
});
