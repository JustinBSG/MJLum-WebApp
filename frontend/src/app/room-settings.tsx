import { withRoom } from "@/entry/room-gate";
import { router, useFocusEffect, type Href } from "expo-router";
import { useCallback, useState, useSyncExternalStore } from "react";
import { ScrollView, StyleSheet, TextInput, View } from "react-native";

import { createRoomClient, type RoomClient } from "@/api";
import { GlassBackButton } from "@/components/glass-surface";
import {
  Action,
  GroupedCard,
  palette,
  SectionHeader,
} from "@/components/table-ui";
import { ThemedText } from "@/components/themed-text";
import { currentAccount } from "@/entry/account";
import { adoptRoomSnapshot, bindScorekeeper } from "@/entry/bind-room";
import {
  currentRoom,
  forgetRoom,
  gmControlsDisabled,
} from "@/entry/current-room";
import { readPublicConfig } from "@/entry/public-config";
import {
  adoptMembers,
  roomMembers,
  subscribeMembers,
} from "@/entry/room-data";
import { errorCode, openedRoom } from "@/entry/rooms";
import { sharePath } from "@/entry/share";
import { useIPadLayout } from "@/hooks/use-ipad-layout";
import { APP_LOCALE } from "@/locale";

type Member = {
  userId: string;
  name: string;
  role: "gm" | "player";
  leftAt: string | null;
};

function GameRoomSettingsScreen() {
  const { isWideLandscape } = useIPadLayout();
  const room = currentRoom();
  const locked = room ? gmControlsDisabled(room.role) : true;
  const members = useSyncExternalStore(
    subscribeMembers,
    roomMembers,
    roomMembers,
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [pendingKick, setPendingKick] = useState<string | null>(null);

  const load = useCallback(() => {
    const client = roomClient();
    const open = currentRoom();
    if (!client || !open) return;
    void client.listMembers(open.roomId).then((result) => {
      if (result.status === 200) adoptMembers(result.body);
    });
  }, []);

  useFocusEffect(load);

  async function leave() {
    const client = roomClient();
    const open = currentRoom();
    if (!client || !open) return;
    const result = await client.leaveRoom(open.roomId);
    if (result.status !== 200) {
      setNotice("未能離開牌局室。");
      return;
    }
    forgetRoom();
    router.replace("/" as Href);
  }

  async function changeRole(member: Member, role: "gm" | "player") {
    const client = roomClient();
    const open = currentRoom();
    if (!client || !open || locked) return;
    const result = await client.setMemberRole(open.roomId, member.userId, role);
    if (errorCode(result.body) === "last_gm") {
      setNotice("牌局室要保留一位 GM。");
      return;
    }
    if (result.status !== 200) {
      setNotice("未能更改身份。");
      return;
    }
    setNotice(null);
    await bindScorekeeper();
    load();
  }

  async function kick(member: Member, confirm: boolean) {
    const client = roomClient();
    const open = currentRoom();
    if (!client || !open || locked) return;
    const result = await client.kickMember(open.roomId, member.userId, confirm);
    if (errorCode(result.body) === "confirm_delete") {
      setPendingKick(member.userId);
      setNotice("踢走最後一位會刪除整個牌局室。確定繼續？");
      return;
    }
    if (result.status !== 200) {
      setNotice("未能踢出。");
      return;
    }
    setPendingKick(null);
    setNotice(null);
    if (record(result.body).deleted === true) {
      forgetRoom();
      router.replace("/" as Href);
      return;
    }
    load();
  }

  async function issueCode() {
    const client = roomClient();
    const open = currentRoom();
    if (!client || !open || locked) return;
    const result = await client.issueRoomCode(open.roomId);
    const next = openedRoom(result.body, open.role);
    if (result.status !== 200 || !next) {
      setNotice("未能產生房間碼。");
      return;
    }
    adoptRoomSnapshot(record(result.body));
    const current = currentRoom();
    if (current?.roomId === open.roomId && current.roomCode === next.roomCode) {
      setNotice(current.roomCode ? `新房間碼 ${current.roomCode}` : null);
    }
  }

  async function closeCode() {
    const client = roomClient();
    const open = currentRoom();
    if (!client || !open || locked || !open.roomCode) return;
    const result = await client.closeRoomCode(open.roomCode);
    if (result.status !== 200) {
      setNotice("未能關閉房間碼。");
      return;
    }
    adoptRoomSnapshot(record(result.body));
    const current = currentRoom();
    if (current?.roomId === open.roomId && current.roomCode === null)
      setNotice("房間碼已關閉。");
  }

  async function clearHistory() {
    const client = roomClient();
    const open = currentRoom();
    if (!client || !open || locked) return;
    const result = await client.clearHistory(open.roomId);
    if (result.status === 200) adoptRoomSnapshot(record(result.body));
    setNotice(
      result.status === 200 ? "牌局紀錄已清除。" : "未能清除牌局紀錄。",
    );
  }

  async function removeRoom() {
    const client = roomClient();
    const open = currentRoom();
    if (!client || !open || locked) return;
    const result = await client.deleteRoomById(open.roomId);
    if (result.status !== 200) {
      setNotice("未能刪除牌局室。");
      return;
    }
    forgetRoom();
    router.replace("/" as Href);
  }

  const active = members.filter((member) => member.leftAt === null);

  const membersSection = (
    <View style={styles.colStack}>
      <SectionHeader title="房間成員" />
      <GroupedCard>
        {active.map((member, idx) => {
          const isGm = member.role === "gm";
          const display = member.name || member.userId;
          const initial = Array.from(display)[0] ?? "？";
          return (
            <View key={member.userId}>
              <View style={styles.memberBlock}>
                <View style={styles.memberTop}>
                  <View style={styles.avatarChip}>
                    <ThemedText style={styles.avatarText}>{initial}</ThemedText>
                  </View>
                  <ThemedText
                    accessibilityLanguage={APP_LOCALE}
                    style={{ flex: 1, fontWeight: "600" }}
                  >
                    {display}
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
                </View>
                <View style={styles.memberActions}>
                  <Action
                    label="設為 GM"
                    disabled={locked || isGm}
                    onPress={() => changeRole(member, "gm")}
                    style={styles.memberAction}
                  />
                  <Action
                    label="設為玩家"
                    disabled={locked || !isGm}
                    onPress={() => changeRole(member, "player")}
                    style={styles.memberAction}
                  />
                  <Action
                    label="踢出"
                    destructive
                    disabled={locked}
                    onPress={() => kick(member, pendingKick === member.userId)}
                    style={styles.memberAction}
                  />
                </View>
              </View>
              {idx < active.length - 1 ? <View style={styles.divider} /> : null}
            </View>
          );
        })}
      </GroupedCard>
    </View>
  );

  const managementSection = (
    <View style={styles.colStack}>
      <SectionHeader title="邀請與分享" />
      <GroupedCard style={styles.cardBody}>
        {room?.shareToken ? (
          <View style={styles.fieldBlock}>
            <ThemedText type="small" themeColor="textSecondary">
              分享連結
            </ThemedText>
            <TextInput
              accessibilityLabel="分享連結"
              value={sharePath(
                typeof location === "undefined" ? "" : location.origin,
                room.shareToken,
              )}
              editable={false}
              selectTextOnFocus
              style={styles.input}
            />
          </View>
        ) : null}
        <Action
          label="產生新房間碼"
          disabled={locked}
          onPress={() => issueCode()}
        />
        <Action
          label="關閉房間碼"
          disabled={locked || !room?.roomCode}
          onPress={() => closeCode()}
        />
      </GroupedCard>

      <SectionHeader title="牌局室管理" />
      <GroupedCard style={styles.cardBody}>
        <Action label="離開牌局室" onPress={() => leave()} />
        <Action
          label="清除牌局紀錄"
          destructive
          disabled={locked}
          onPress={() => clearHistory()}
        />
        <Action
          label="刪除牌局室"
          destructive
          disabled={locked}
          onPress={() => removeRoom()}
        />
      </GroupedCard>
    </View>
  );

  return (
    <View style={styles.safe}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[
          styles.container,
          isWideLandscape && styles.containerLandscape,
        ]}
      >
        <View style={styles.headerRow}>
          <GlassBackButton
            label="牌局"
            onPress={() => router.replace("/table" as Href)}
          />
          <ThemedText accessibilityLanguage={APP_LOCALE} type="title">
            牌局室設定
          </ThemedText>
        </View>

        <View style={styles.metaRow}>
          <ThemedText
            accessibilityLanguage={APP_LOCALE}
            themeColor="textSecondary"
          >
            {room ? room.roomName : "請先進入牌局室。"}
          </ThemedText>
          {room?.roomCode ? (
            <View style={styles.codeBadge}>
              <ThemedText type="smallBold" style={styles.codeBadgeText}>
                {`房間碼 ${room.roomCode}`}
              </ThemedText>
            </View>
          ) : null}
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
            <View style={{ flex: 1 }}>{membersSection}</View>
            <View style={{ flex: 1 }}>{managementSection}</View>
          </View>
        ) : (
          <>
            {membersSection}
            {managementSection}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function roomClient(): RoomClient | null {
  const account = currentAccount();
  const config = readPublicConfig();
  const room = currentRoom();
  if (!account || !config || !room) return null;
  return createRoomClient(config, undefined, {
    accessToken: account.accessToken,
    role: room.role,
  });
}

function record(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {};
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.background },
  container: {
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
    padding: 20,
    paddingBottom: 48,
    gap: 14,
  },
  containerLandscape: {
    maxWidth: 1040,
    paddingHorizontal: 32,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 4,
    flexWrap: "wrap",
  },
  codeBadge: {
    backgroundColor: palette.selected,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  codeBadgeText: {
    color: palette.primary,
    fontVariant: ["tabular-nums"],
  },
  splitColumns: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 24,
  },
  colStack: {
    gap: 14,
  },
  memberBlock: {
    padding: 16,
    gap: 12,
    backgroundColor: palette.surface,
  },
  memberTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatarChip: {
    width: 34,
    height: 34,
    borderRadius: 11,
    borderCurve: "continuous",
    backgroundColor: palette.selected,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 15,
    fontWeight: "700",
    color: palette.primary,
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
  memberActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  memberAction: {
    flex: 1,
    minWidth: 92,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: palette.line,
    marginLeft: 16,
  },
  cardBody: {
    padding: 18,
    gap: 12,
    borderRadius: 24,
  },
  fieldBlock: {
    gap: 6,
  },
  input: {
    minHeight: 46,
    borderRadius: 12,
    borderCurve: "continuous",
    paddingHorizontal: 14,
    fontSize: 15,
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

export default withRoom(GameRoomSettingsScreen);
