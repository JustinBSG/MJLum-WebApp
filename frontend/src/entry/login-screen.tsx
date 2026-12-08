import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, TextInput, View } from "react-native";
import * as Linking from "expo-linking";
import { LogIn, Mail } from "lucide-react-native";

import { requestEmailCode, verifyEmailCode, googleSignInUrl } from "@/auth";
import { BrandMark } from "@/components/brand-mark";
import {
  Action,
  GroupedCard,
  palette,
  SectionHeader,
} from "@/components/table-ui";
import { ThemedText } from "@/components/themed-text";
import { useIPadLayout } from "@/hooks/use-ipad-layout";
import { APP_LOCALE } from "@/locale";
import { signIn } from "./account";
import { canResend } from "./code-cooldown";
import { readPublicConfig } from "./public-config";

export function LoginScreen() {
  const { isWideLandscape } = useIPadLayout();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentAt, setSentAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const waiting = !canResend(sentAt, now);

  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [waiting]);

  async function google() {
    const config = readPublicConfig();
    if (!config) {
      setNotice("網站尚未連接登入服務。");
      return;
    }
    await Linking.openURL(googleSignInUrl(config, windowLocation()));
  }

  async function sendCode() {
    const config = readPublicConfig();
    if (!config) {
      setNotice("網站尚未連接登入服務。");
      return;
    }
    const address = email.trim();
    if (address === "") {
      setNotice("請輸入電郵。");
      return;
    }
    if (!canResend(sentAt, Date.now())) return;
    setBusy(true);
    try {
      await requestEmailCode(config, address);
      setSentAt(Date.now());
      setNotice("驗證碼已送出。60 秒後可以再傳送。");
    } catch {
      setNotice("驗證碼未能送出。");
    } finally {
      setBusy(false);
    }
  }

  async function submitCode() {
    const config = readPublicConfig();
    if (!config) {
      setNotice("網站尚未連接登入服務。");
      return;
    }
    const address = email.trim();
    const token = code.trim();
    if (address === "" || token === "") {
      setNotice("請輸入電郵同驗證碼。");
      return;
    }
    setBusy(true);
    try {
      const session = await verifyEmailCode(config, address, token);
      signIn(session);
    } catch {
      setNotice("驗證碼不正確。");
    } finally {
      setBusy(false);
    }
  }

  const formColumn = (
    <View style={styles.formCol}>
      <GroupedCard style={styles.cardBody}>
        <Action
          label="使用 Google 帳戶"
          icon={LogIn}
          primary
          disabled={busy}
          onPress={() => google()}
        />
      </GroupedCard>

      <SectionHeader title="電郵驗證碼" />
      <GroupedCard style={styles.cardBody}>
        <View style={styles.fieldRow}>
          <Mail size={18} color={palette.muted} aria-hidden />
          <TextInput
            accessibilityLabel="電郵"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            placeholder="電郵"
            placeholderTextColor={palette.muted}
            style={styles.input}
          />
        </View>
        <Action
          label="傳送驗證碼"
          disabled={busy || waiting}
          onPress={() => sendCode()}
        />
        <TextInput
          accessibilityLabel="驗證碼"
          autoComplete="one-time-code"
          keyboardType="number-pad"
          value={code}
          onChangeText={setCode}
          placeholder="6 位數字驗證碼"
          placeholderTextColor={palette.muted}
          style={styles.inputBox}
        />
        <Action
          label="以驗證碼登入"
          primary
          disabled={busy}
          onPress={() => submitCode()}
        />
      </GroupedCard>

      {notice ? (
        <View style={styles.noticePill}>
          <ThemedText accessibilityLanguage={APP_LOCALE} style={styles.noticeText}>
            {notice}
          </ThemedText>
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={styles.safe}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.container,
          isWideLandscape && styles.containerLandscape,
        ]}
      >
        {isWideLandscape ? (
          <View style={styles.splitRow}>
            <View style={styles.leftHeroCol}>
              <View style={styles.brandRow}>
                <BrandMark size={56} />
                <ThemedText style={styles.nameLarge}>麻雀諗</ThemedText>
              </View>
              <ThemedText style={styles.eyebrow}>香港麻雀・雲端牌局室</ThemedText>
              <ThemedText style={styles.titleLarge}>登入</ThemedText>
              <ThemedText themeColor="textSecondary">
                使用 Google 帳戶，或者電郵驗證碼。
              </ThemedText>
            </View>
            <View style={styles.rightFormCol}>{formColumn}</View>
          </View>
        ) : (
          <>
            <View style={styles.brandRowCenter}>
              <BrandMark size={40} />
              <ThemedText style={styles.name}>麻雀諗</ThemedText>
            </View>
            <View style={styles.hero}>
              <ThemedText style={styles.eyebrow}>香港麻雀・雲端牌局室</ThemedText>
              <ThemedText accessibilityLanguage={APP_LOCALE} type="title">
                登入
              </ThemedText>
              <ThemedText
                accessibilityLanguage={APP_LOCALE}
                themeColor="textSecondary"
              >
                使用 Google 帳戶，或者電郵驗證碼。
              </ThemedText>
            </View>
            {formColumn}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function windowLocation(): string {
  const location = (globalThis as { location?: { href?: string } }).location;
  return location?.href?.split("#")[0] ?? "http://localhost:8081";
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.background },
  container: {
    flexGrow: 1,
    justifyContent: "center",
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    paddingHorizontal: 20,
    paddingVertical: 28,
    gap: 16,
  },
  containerLandscape: {
    maxWidth: 1000,
    paddingHorizontal: 32,
  },
  splitRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 40,
    width: "100%",
  },
  leftHeroCol: {
    flex: 5,
    alignItems: "flex-start",
    gap: 12,
  },
  rightFormCol: {
    flex: 6,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 4,
  },
  brandRowCenter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 4,
  },
  name: { fontWeight: "700", fontSize: 20, letterSpacing: -0.2 },
  nameLarge: { fontWeight: "700", fontSize: 28, lineHeight: 34, letterSpacing: -0.4 },
  titleLarge: { fontSize: 38, lineHeight: 46, fontWeight: "700", letterSpacing: -0.6 },
  eyebrow: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: "600",
    color: palette.primary,
  },
  hero: {
    gap: 6,
    paddingHorizontal: 4,
  },
  formCol: {
    gap: 14,
  },
  cardBody: {
    padding: 18,
    gap: 12,
    borderRadius: 24,
  },
  fieldRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 48,
    borderRadius: 12,
    borderCurve: "continuous",
    backgroundColor: palette.grouped,
    paddingHorizontal: 14,
  },
  input: {
    flex: 1,
    minHeight: 44,
    fontSize: 17,
    color: palette.ink,
  },
  inputBox: {
    minHeight: 48,
    borderRadius: 12,
    borderCurve: "continuous",
    paddingHorizontal: 14,
    fontSize: 17,
    color: palette.ink,
    backgroundColor: palette.grouped,
  },
  noticePill: {
    backgroundColor: palette.selected,
    borderRadius: 16,
    borderCurve: "continuous",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  noticeText: {
    color: palette.primary,
    fontSize: 15,
    fontWeight: "600",
  },
});
