import { router, useFocusEffect, type Href } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import {
  ChevronRight,
  CirclePlus,
  DoorOpen,
  KeyRound,
  UserCog,
  Users,
} from "lucide-react-native";

import { createRoomClient } from "@/api";
import { BrandMark } from "@/components/brand-mark";
import { GlassPillButton } from "@/components/glass-surface";
import {
  Action,
  GroupedCard,
  palette,
  SectionHeader,
} from "@/components/table-ui";
import { ThemedText } from "@/components/themed-text";
import { currentAccount } from "@/entry/account";
import { readPublicConfig } from "@/entry/public-config";
import { accountNameError } from "@/entry/profile";
import {
  CODE_UNAVAILABLE,
  codeUnavailable,
  errorCode,
  listedRooms,
  openedRoom,
  type ListedRoom,
} from "@/entry/rooms";
import { claimLaunchReopen, enterRoom, roomToReopen } from "@/entry/reopen";
import { useIPadLayout } from "@/hooks/use-ipad-layout";
import { APP_LOCALE } from "@/locale";

export default function JoinedRoomsScreen() {
  const { isWideLandscape } = useIPadLayout();
  const [rooms, setRooms] = useState<ListedRoom[]>([]);
  const [roomName, setRoomName] = useState("");
  const [code, setCode] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(() => {
    const account = currentAccount();
    const config = readPublicConfig();
    if (!account || !config) return;
    const client = createRoomClient(config, undefined, {
      accessToken: account.accessToken,
      role: "gm",
    });
    void client.listRooms().then((result) => {
      if (result.status === 200) setRooms(listedRooms(result.body));
    });
  }, []);

  useFocusEffect(load);

  useEffect(() => {
    const account = currentAccount();
    if (!account || !claimLaunchReopen()) return;
    const room = roomToReopen(account.userId, Date.now());
    if (!room) return;
    enterRoom(account.userId, room);
    router.replace("/table" as Href);
  }, []);

  async function createRoom() {
    const nameError = accountNameError(roomName);
    if (nameError === "empty") {
      setNotice("請輸入牌局室名稱。");
      return;
    }
    if (nameError === "too-long") {
      setNotice("牌局室名稱要少於 20 個字。");
      return;
    }
    const client = signedInClient();
    if (!client) {
      setNotice("網站尚未連接登入服務。");
      return;
    }
    const result = await client.createRoom(roomName.trim());
    const opened = openedRoom(result.body, "gm");
    if (result.status !== 200 || !opened) {
      setNotice("未能建立牌局室。");
      return;
    }
    const account = currentAccount();
    if (account) enterRoom(account.userId, opened);
    router.push("/table" as Href);
  }

  async function enterByCode() {
    const client = signedInClient();
    if (!client) {
      setNotice("網站尚未連接登入服務。");
      return;
    }
    let result;
    try {
      result = await client.checkRoomCode(code.trim());
    } catch {
      setNotice(CODE_UNAVAILABLE);
      return;
    }
    if (codeUnavailable(result.status, errorCode(result.body))) {
      setNotice(CODE_UNAVAILABLE);
      return;
    }
    const opened = openedRoom(result.body, "player");
    if (result.status !== 200 || !opened) {
      setNotice("未能進入牌局室。");
      return;
    }
    const account = currentAccount();
    if (account) enterRoom(account.userId, opened);
    router.push("/table" as Href);
  }

  const roomsSection = (
    <View style={styles.colStack}>
      <SectionHeader title="已加入的牌局室" />
      {rooms.length === 0 ? (
        <View style={styles.emptyCard}>
          <DoorOpen color={palette.muted} size={30} aria-hidden />
          <ThemedText accessibilityLanguage={APP_LOCALE} type="subtitle">
            未有加入的牌局室
          </ThemedText>
          <ThemedText
            accessibilityLanguage={APP_LOCALE}
            type="small"
            themeColor="textSecondary"
            style={{ textAlign: "center" }}
          >
            建立新牌局室，或輸入房間碼加入朋友嘅枱。
          </ThemedText>
        </View>
      ) : (
        <GroupedCard>
          {rooms.map((room, idx) => {
            const isGm = room.role === "gm";
            return (
              <View key={room.roomId}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${room.roomName} · ${isGm ? "GM" : "玩家"}`}
                  onPress={() => {
                    const account = currentAccount();
                    if (account) enterRoom(account.userId, room);
                    router.push("/table" as Href);
                  }}
                  style={({ pressed }) => [
                    styles.roomRow,
                    pressed && styles.rowPressed,
                  ]}
                >
                  <View
                    style={[
                      styles.iconTile,
                      {
                        backgroundColor: isGm
                          ? palette.primary
                          : palette.indigo,
                      },
                    ]}
                  >
                    <Users color="#FFFFFF" size={18} aria-hidden />
                  </View>
                  <ThemedText style={{ flex: 1, fontWeight: "600" }}>
                    {room.roomName}
                  </ThemedText>
                  <View
                    style={[
                      styles.roleBadge,
                      isGm ? styles.roleBadgeGm : styles.roleBadgePlayer,
                    ]}
                  >
                    <ThemedText
                      type="smallBold"
                      style={{
                        color: isGm ? palette.primary : palette.muted,
                      }}
                    >
                      {isGm ? "GM" : "玩家"}
                    </ThemedText>
                  </View>
                  <ChevronRight color={palette.tertiary} size={18} aria-hidden />
                </Pressable>
                {idx < rooms.length - 1 ? <View style={styles.divider} /> : null}
              </View>
            );
          })}
        </GroupedCard>
      )}
    </View>
  );

  const actionsSection = (
    <View style={styles.colStack}>
      <SectionHeader title="開新室或加入" />
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View
            style={[styles.iconTile, { backgroundColor: palette.switchOn }]}
          >
            <CirclePlus color="#FFFFFF" size={18} aria-hidden />
          </View>
          <ThemedText type="subtitle">建立牌局室</ThemedText>
        </View>
        <TextInput
          accessibilityLabel="牌局室名稱"
          value={roomName}
          onChangeText={setRoomName}
          placeholder="牌局室名稱"
          placeholderTextColor={palette.muted}
          style={styles.input}
        />
        <Action label="建立牌局室" primary onPress={() => createRoom()} />
      </View>

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={[styles.iconTile, { backgroundColor: palette.primary }]}>
            <KeyRound color="#FFFFFF" size={18} aria-hidden />
          </View>
          <ThemedText type="subtitle">以房間碼進入</ThemedText>
        </View>
        <TextInput
          accessibilityLabel="房間碼"
          autoCapitalize="characters"
          value={code}
          onChangeText={setCode}
          placeholder="6 位房間碼"
          placeholderTextColor={palette.muted}
          style={styles.input}
        />
        <Action label="以房間碼進入" onPress={() => enterByCode()} />
      </View>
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
        <View style={styles.topRow}>
          <View style={styles.brandRow}>
            <BrandMark size={38} />
            <ThemedText accessibilityLanguage={APP_LOCALE} type="title">
              牌局室
            </ThemedText>
          </View>
          <GlassPillButton
            label="帳戶設定"
            icon={UserCog}
            onPress={() => router.push("/settings" as Href)}
          />
        </View>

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

        {isWideLandscape ? (
          <View style={styles.splitColumns}>
            <View style={{ flex: 1 }}>{roomsSection}</View>
            <View style={{ flex: 1 }}>{actionsSection}</View>
          </View>
        ) : (
          <>
            {roomsSection}
            {actionsSection}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function signedInClient() {
  const account = currentAccount();
  const config = readPublicConfig();
  if (!account || !config) return null;
  return createRoomClient(config, undefined, {
    accessToken: account.accessToken,
    role: "player",
  });
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.background },
  container: {
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
    padding: 20,
    paddingBottom: 48,
    gap: 16,
  },
  containerLandscape: {
    maxWidth: 1020,
    paddingHorizontal: 32,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  splitColumns: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 24,
  },
  colStack: {
    gap: 14,
  },
  emptyCard: {
    alignItems: "center",
    gap: 8,
    padding: 28,
    borderRadius: 24,
    borderCurve: "continuous",
    backgroundColor: palette.surface,
    boxShadow: "0 2px 12px rgba(0, 0, 0, 0.04)",
  },
  roomRow: {
    minHeight: 62,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: palette.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  rowPressed: {
    backgroundColor: "rgba(0, 0, 0, 0.05)",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: palette.line,
    marginLeft: 62,
  },
  iconTile: {
    width: 34,
    height: 34,
    borderRadius: 9,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
  },
  roleBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  roleBadgeGm: {
    backgroundColor: palette.selected,
  },
  roleBadgePlayer: {
    backgroundColor: palette.fill,
  },
  card: {
    backgroundColor: palette.surface,
    borderRadius: 24,
    borderCurve: "continuous",
    boxShadow: "0 2px 12px rgba(0, 0, 0, 0.04)",
    padding: 20,
    gap: 14,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  input: {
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
