import { router, type Href } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, TextInput, View } from "react-native";

import { createRoomClient } from "@/api";
import { saveProfile } from "@/auth";
import { GlassBackButton } from "@/components/glass-surface";
import {
  Action,
  GroupedCard,
  palette,
  SectionHeader,
} from "@/components/table-ui";
import { ThemedText } from "@/components/themed-text";
import { currentAccount, signIn, signOut } from "@/entry/account";
import { accountNameError, graphemes } from "@/entry/profile";
import { readPublicConfig } from "@/entry/public-config";
import { DELETE_ACCOUNT, SAVE_NAME, SETTINGS_TITLE } from "@/entry/settings";
import { APP_LOCALE } from "@/locale";

export default function AccountSettingsScreen() {
  const account = currentAccount();
  const [name, setName] = useState(account?.name ?? "");
  const [notice, setNotice] = useState<string | null>(null);
  const [logo, setLogo] = useState(account?.logo ?? "");

  async function save() {
    const error = accountNameError(name);
    if (error === "empty") {
      setNotice("請輸入名稱。");
      return;
    }
    if (error === "too-long") {
      setNotice("名稱要少於 20 個字。");
      return;
    }
    if (graphemes(logo.trim()).length !== 1) {
      setNotice("標誌請輸入一個字或表情符號。");
      return;
    }
    const client = signedInClient();
    if (!client) {
      setNotice("網站尚未連接登入服務。");
      return;
    }
    const result = await client.renameAccount(name.trim());
    if (result.status !== 200) {
      setNotice("未能更新名稱。");
      return;
    }
    const config = readPublicConfig();
    if (!config || !account) return;
    try {
      signIn(await saveProfile(config, account, name, logo.trim()));
    } catch {
      setNotice("未能更新帳戶資料，請再試。");
      return;
    }
    setNotice(null);
  }

  async function remove() {
    const client = signedInClient();
    if (!client) {
      setNotice("網站尚未連接登入服務。");
      return;
    }
    const result = await client.deleteAccount();
    if (result.status !== 200) {
      setNotice("未能刪除帳戶。");
      return;
    }
    signOut();
    router.replace("/" as Href);
  }

  return (
    <View style={styles.safe}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.container}
      >
        <View style={styles.headerRow}>
          <GlassBackButton
            label="牌局室"
            onPress={() => router.replace("/" as Href)}
          />
          <ThemedText accessibilityLanguage={APP_LOCALE} type="title">
            {SETTINGS_TITLE}
          </ThemedText>
        </View>

        <ThemedText
          accessibilityLanguage={APP_LOCALE}
          themeColor="textSecondary"
          style={{ paddingHorizontal: 4 }}
        >
          名稱和標誌只屬於這個帳戶。可以獨立更改標誌。
        </ThemedText>

        <GroupedCard style={styles.profileCard}>
          <View
            style={styles.logo}
            accessibilityLabel={logo === "" ? "未有標誌" : `標誌 ${logo}`}
          >
            <ThemedText style={styles.logoText}>
              {logo === "" ? "？" : logo}
            </ThemedText>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <ThemedText type="subtitle">{name.trim() || "未命名"}</ThemedText>
            {account?.email ? (
              <ThemedText
                accessibilityLanguage={APP_LOCALE}
                type="small"
                themeColor="textSecondary"
              >
                {account.email}
              </ThemedText>
            ) : null}
          </View>
        </GroupedCard>

        <SectionHeader title="名稱與標誌" />
        <GroupedCard style={styles.cardBody}>
          <View style={styles.fieldBlock}>
            <ThemedText type="small" themeColor="textSecondary">
              名稱
            </ThemedText>
            <TextInput
              accessibilityLabel="名稱"
              value={name}
              onChangeText={setName}
              placeholder="名稱"
              placeholderTextColor={palette.muted}
              style={styles.input}
            />
          </View>
          <Action label={SAVE_NAME} primary onPress={() => save()} />
          <View style={styles.fieldBlock}>
            <ThemedText type="small" themeColor="textSecondary">
              標誌
            </ThemedText>
            <TextInput
              accessibilityLabel="更改標誌"
              value={logo}
              onChangeText={setLogo}
              placeholder="一個字或表情符號"
              placeholderTextColor={palette.muted}
              style={styles.input}
            />
          </View>
          <Action label="儲存標誌" onPress={() => save()} />
        </GroupedCard>

        <SectionHeader title="帳戶管理" />
        <GroupedCard style={styles.cardBody}>
          <Action
            label={DELETE_ACCOUNT}
            destructive
            onPress={() => remove()}
          />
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

function signedInClient() {
  const signedIn = currentAccount();
  const config = readPublicConfig();
  if (!signedIn || !config) return null;
  return createRoomClient(config, undefined, {
    accessToken: signedIn.accessToken,
    role: "player",
  });
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.background },
  container: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    padding: 20,
    paddingBottom: 48,
    gap: 14,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    padding: 18,
    borderRadius: 24,
  },
  cardBody: {
    padding: 18,
    gap: 14,
    borderRadius: 24,
  },
  fieldBlock: {
    gap: 6,
  },
  logo: {
    width: 64,
    height: 64,
    borderRadius: 20,
    borderCurve: "continuous",
    backgroundColor: palette.selected,
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "700",
    color: palette.primary,
  },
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
