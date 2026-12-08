import { router, useLocalSearchParams, type Href } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";

import { createRoomClient } from "@/api";
import { BrandMark } from "@/components/brand-mark";
import { Action, GroupedCard, palette } from "@/components/table-ui";
import { ThemedText } from "@/components/themed-text";
import { currentAccount } from "@/entry/account";
import { readPublicConfig } from "@/entry/public-config";
import { errorCode, openedRoom } from "@/entry/rooms";
import { enterRoom } from "@/entry/reopen";
import { LINK_UNAVAILABLE, linkUnavailable } from "@/entry/share";
import { APP_LOCALE } from "@/locale";

export default function JoinByLinkScreen() {
  const params = useLocalSearchParams<{ token?: string }>();
  const token = typeof params.token === "string" ? params.token : "";
  const [notice, setNotice] = useState(() =>
    readPublicConfig() ? "正在進入牌局室…" : LINK_UNAVAILABLE,
  );
  const failed = notice === LINK_UNAVAILABLE;

  useEffect(() => {
    const account = currentAccount();
    const config = readPublicConfig();
    if (!account || !config || token === "") {
      return;
    }
    const client = createRoomClient(config, undefined, {
      accessToken: account.accessToken,
      role: "player",
    });
    void client.joinByShare(token).then((result) => {
      const opened = openedRoom(result.body, "player");
      if (
        linkUnavailable(result.status, errorCode(result.body)) ||
        result.status !== 200 ||
        !opened
      ) {
        setNotice(LINK_UNAVAILABLE);
        return;
      }
      enterRoom(account.userId, opened);
      router.replace("/table" as Href);
    });
  }, [token]);

  return (
    <View style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <GroupedCard style={styles.card}>
          <BrandMark size={56} />
          <ThemedText accessibilityLanguage={APP_LOCALE} type="title">
            加入牌局室
          </ThemedText>
          {!failed ? <ActivityIndicator color={palette.muted} /> : null}
          <ThemedText
            accessibilityLanguage={APP_LOCALE}
            themeColor="textSecondary"
            style={{ textAlign: "center" }}
          >
            {notice}
          </ThemedText>
          {failed ? (
            <Action
              label="返回牌局室"
              primary
              onPress={() => router.replace("/" as Href)}
              style={{ alignSelf: "stretch" }}
            />
          ) : null}
        </GroupedCard>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.background },
  container: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
    maxWidth: 480,
    alignSelf: "center",
    width: "100%",
  },
  card: {
    borderRadius: 26,
    padding: 28,
    gap: 16,
    alignItems: "center",
  },
});
