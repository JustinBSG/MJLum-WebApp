import { useEffect, useState, useSyncExternalStore } from "react";
import { router, Stack } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";

import { Action, palette, SectionHeader } from "@/components/table-ui";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { useIPadLayout } from "@/hooks/use-ipad-layout";
import { APP_LOCALE } from "@/locale";
import { useRuleRepository } from "@/rules/repository";
import { missingHighFans } from "@/rules/setup";
import type { RuleSetup } from "@/rules/types";
import { clearRoster, peekRoster } from "@/session/pending-roster";
import { useSessionRepository } from "@/session/repository";
import { claimOutbound, namedPlayer, seatCount, sessionFromRoster } from "@/session/session";
import { currentRoom } from "./current-room";
import { roomMembers, subscribeMembers } from "./room-data";
import { withRoom } from "./room-gate";

function SeatScreen() {
  const { isWideLandscape } = useIPadLayout();
  const members = useSyncExternalStore(subscribeMembers, roomMembers, roomMembers);
  const rulesRepo = useRuleRepository();
  const sessions = useSessionRepository();
  const [rules, setRules] = useState<RuleSetup | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [dealer, setDealer] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const locked = currentRoom()?.role !== "gm";
  const active = members.filter((m) => m.leftAt === null && m.name.trim() !== "");

  useEffect(() => {
    let live = true;
    void rulesRepo.getActive().then((r) => {
      if (live) setRules(r);
    });
    return () => {
      live = false;
    };
  }, [rulesRepo]);

  const count = rules ? seatCount(rules) : 0;

  async function start() {
    if (!rules || locked || busy || selected.length !== count) return;
    setBusy(true);
    setError("");
    try {
      if (await sessions.getOpen()) {
        router.replace("/session");
        return;
      }
      const carried = peekRoster();
      const players = (carried?.players ?? []).map((p) => ({ ...p }));
      for (const member of active) {
        const existing = players.find((p) => p.accountId === member.userId);
        if (existing) existing.name = member.name;
        else players.push({ ...namedPlayer(member.name, players.length), accountId: member.userId });
      }
      const seatPlayerIds = selected.map((id) => {
        const player = players.find((p) => p.accountId === id);
        if (!player || !active.some((m) => m.userId === id)) {
          throw new Error("玩家已離開牌局室。");
        }
        return player.id;
      });
      const session = sessionFromRoster({
        rules,
        players,
        seatPlayerIds,
        dealerIndex: rules.trackDealer ? dealer : null,
        startedAt: new Date().toISOString(),
      });
      const archived = await sessions.listArchived();
      const claimed = claimOutbound(session, archived);
      await sessions.transition(
        claimed.session,
        archived.map((s) => (s.id === claimed.archive?.id ? claimed.archive : s)),
      );
      clearRoster();
      router.replace("/session");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "未能開始牌局。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ThemedView style={styles.screen}>
      <Stack.Screen options={{ title: "入座" }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[
          styles.content,
          isWideLandscape && styles.contentLandscape,
        ]}
      >
        <View style={styles.intro}>
          <ThemedText type="subtitle">齊人就開枱</ThemedText>
          <ThemedText themeColor="textSecondary">
            選擇已加入牌局室的帳戶入座。名稱由帳戶設定管理。
          </ThemedText>
        </View>
        <View style={styles.statusRow}>
          {rules ? (
            <View style={styles.ruleBadge}>
              <ThemedText
                accessibilityLanguage={APP_LOCALE}
                type="smallBold"
                style={styles.ruleBadgeText}
              >
                {rules.name}
              </ThemedText>
            </View>
          ) : null}
          <ThemedText type="small" themeColor="textSecondary">
            {`已選 ${selected.length} / ${count} 位`}
          </ThemedText>
        </View>

        {rules && missingHighFans(rules).length > 0 ? (
          <ThemedText
            accessibilityLanguage={APP_LOCALE}
            style={{ color: palette.negative }}
          >{`請先填 ${missingHighFans(rules).join("、")} 番嘅食糊分數`}</ThemedText>
        ) : null}

        <SectionHeader title="選擇入座玩家" />
        <View style={isWideLandscape ? styles.seatGrid : styles.seatStack}>
          {active.map((member) => {
            const seatIdx = selected.indexOf(member.userId);
            const isChosen = seatIdx >= 0;
            return (
              <View
                key={member.userId}
                style={[styles.seatCard, isWideLandscape && styles.seatGridCard]}
              >
                <Action
                  label={`${isChosen ? `座位 ${seatIdx + 1} · ` : ""}${member.name}`}
                  selected={isChosen}
                  disabled={locked || busy || (!isChosen && selected.length >= count)}
                  onPress={() => {
                    setSelected((ids) =>
                      ids.includes(member.userId)
                        ? ids.filter((id) => id !== member.userId)
                        : [...ids, member.userId],
                    );
                    setDealer(0);
                  }}
                />
                {rules?.trackDealer && isChosen ? (
                  <Action
                    label={`起莊 · ${member.name}`}
                    selected={dealer === seatIdx}
                    disabled={locked || busy}
                    onPress={() => setDealer(seatIdx)}
                  />
                ) : null}
              </View>
            );
          })}
        </View>

        {error ? (
          <ThemedText style={{ color: palette.negative }}>{error}</ThemedText>
        ) : null}

        <View style={isWideLandscape ? styles.ctaLandscape : undefined}>
          <Action
            label={busy ? "正在儲存紀錄…" : "開始記分"}
            primary
            disabled={
              locked ||
              busy ||
              !rules ||
              selected.length !== count ||
              !!(rules && missingHighFans(rules).length)
            }
            onPress={() => start()}
          />
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
    padding: 20,
    gap: 16,
    paddingBottom: 48,
  },
  contentLandscape: {
    maxWidth: 1080,
  },
  intro: {
    gap: 4,
    paddingHorizontal: 4,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flexWrap: "wrap",
  },
  ruleBadge: {
    alignSelf: "flex-start",
    backgroundColor: palette.selected,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  ruleBadgeText: {
    color: palette.primary,
  },
  seatStack: {
    gap: 12,
  },
  seatGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
  },
  seatCard: {
    gap: 12,
    padding: 18,
    borderRadius: 22,
    borderCurve: "continuous",
    backgroundColor: palette.surface,
    boxShadow: "0 1px 4px rgba(0, 0, 0, 0.04)",
  },
  seatGridCard: {
    width: "48.8%",
  },
  ctaLandscape: {
    alignSelf: "center",
    width: "100%",
    maxWidth: 420,
    marginTop: 4,
  },
});

export default withRoom(SeatScreen);
