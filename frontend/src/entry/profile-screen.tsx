import { useState } from "react";
import { ScrollView, StyleSheet, TextInput, View } from "react-native";

import { BrandMark } from "@/components/brand-mark";
import { Action, GroupedCard, palette } from "@/components/table-ui";
import { ThemedText } from "@/components/themed-text";
import { APP_LOCALE } from "@/locale";
import { currentAccount, signIn } from "./account";
import { defaultLogo, accountNameError } from "./profile";
import { saveProfile } from "../auth";
import { readPublicConfig } from "./public-config";

export function ProfileScreen() {
  const [name, setName] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const logo = defaultLogo(name);

  async function save() {
    const error = accountNameError(name);
    if (error === "empty") setNotice("請輸入名稱。");
    else if (error === "too-long") setNotice("名稱要少於 20 個字。");
    else {
      const account = currentAccount();
      const config = readPublicConfig();
      if (!account || !config) return;
      setBusy(true);
      try {
        signIn(await saveProfile(config, account, name));
      } catch {
        setNotice("未能儲存名稱，請再試。");
      } finally {
        setBusy(false);
      }
    }
  }

  return (
    <View style={styles.safe}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.container}
      >
        <View style={styles.brandRow}>
          <BrandMark size={40} />
          <ThemedText style={styles.brandName}>麻雀諗</ThemedText>
        </View>
        <View style={styles.hero}>
          <ThemedText accessibilityLanguage={APP_LOCALE} type="title">
            你的名稱
          </ThemedText>
          <ThemedText
            accessibilityLanguage={APP_LOCALE}
            themeColor="textSecondary"
          >
            第一次登入先要名稱。標誌用名稱的第一個字。
          </ThemedText>
        </View>
        <GroupedCard style={styles.card}>
          <View
            style={styles.logo}
            accessibilityLabel={logo === "" ? "未有標誌" : `標誌 ${logo}`}
          >
            <ThemedText style={styles.logoText}>
              {logo === "" ? "？" : logo}
            </ThemedText>
          </View>
          <TextInput
            accessibilityLabel="名稱"
            value={name}
            onChangeText={setName}
            placeholder="名稱"
            placeholderTextColor={palette.muted}
            style={styles.input}
          />
          <Action
            label="儲存名稱"
            primary
            disabled={busy}
            onPress={() => save()}
            style={{ alignSelf: "stretch" }}
          />
          {currentAccount()?.email ? (
            <ThemedText
              accessibilityLanguage={APP_LOCALE}
              type="small"
              themeColor="textSecondary"
            >
              {currentAccount()?.email}
            </ThemedText>
          ) : null}
        </GroupedCard>
        {notice ? (
          <View style={styles.noticePill}>
            <ThemedText
              accessibilityLanguage={APP_LOCALE}
              style={styles.noticeText}
            >
              {notice}
            </ThemedText>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.background },
  container: {
    flexGrow: 1,
    justifyContent: "center",
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
    padding: 20,
    gap: 16,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 4,
  },
  brandName: { fontWeight: "700", fontSize: 20, letterSpacing: -0.2 },
  hero: { gap: 6, paddingHorizontal: 4 },
  card: {
    borderRadius: 24,
    padding: 22,
    gap: 16,
    alignItems: "center",
  },
  logo: {
    width: 72,
    height: 72,
    borderRadius: 22,
    borderCurve: "continuous",
    backgroundColor: palette.selected,
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: { fontSize: 32, lineHeight: 38, fontWeight: "700", color: palette.primary },
  input: {
    alignSelf: "stretch",
    minHeight: 48,
    borderRadius: 12,
    borderCurve: "continuous",
    paddingHorizontal: 14,
    fontSize: 17,
    color: palette.ink,
    backgroundColor: palette.grouped,
  },
  noticePill: {
    backgroundColor: palette.negativeTint,
    borderRadius: 16,
    borderCurve: "continuous",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  noticeText: {
    color: palette.negative,
    fontSize: 15,
    fontWeight: "600",
  },
});
