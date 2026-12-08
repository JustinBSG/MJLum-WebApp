import { useEffect, useState, type ReactNode } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { BrandMark } from "@/components/brand-mark";
import { palette } from "@/components/table-ui";
import { ThemedText } from "@/components/themed-text";
import { openingScreen } from "@/flow";
import {
  currentAccount,
  subscribeAccount,
  type SignedInAccount,
} from "./account";
import { LoginScreen } from "./login-screen";
import { ProfileScreen } from "./profile-screen";
import { restoreSession } from "./restore-session";

export function EntryGate({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<SignedInAccount | null>(
    currentAccount(),
  );
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => subscribeAccount(() => setAccount(currentAccount())), []);
  useEffect(() => {
    let live = true;
    const restore = () =>
      void restoreSession()
        .then(() => {
          if (live) {
            setFailed(false);
            setReady(true);
          }
        })
        .catch(() => {
          if (live) setFailed(true);
        });
    restore();
    const timer = setInterval(restore, 60000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, []);
  if (failed)
    return (
      <View style={styles.screen}>
        <BrandMark size={64} />
        <ActivityIndicator color={palette.muted} />
        <ThemedText themeColor="textSecondary">
          登入服務暫時未能連接，正在重試…
        </ThemedText>
      </View>
    );
  if (!ready)
    return (
      <View style={styles.screen}>
        <BrandMark size={64} />
        <ActivityIndicator color={palette.muted} />
        <ThemedText themeColor="textSecondary">正在確認登入…</ThemedText>
      </View>
    );
  const screen = openingScreen(account);
  if (screen === "login") return <LoginScreen />;
  if (screen === "profile") return <ProfileScreen />;
  return children;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.background,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    gap: 16,
  },
});
