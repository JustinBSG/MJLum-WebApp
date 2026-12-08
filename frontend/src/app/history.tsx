import { withRoom } from "@/entry/room-gate";
import { ChevronRight, History } from "lucide-react-native";
import { DataTable } from "@/components/data-table";
import { GlassBackButton } from "@/components/glass-surface";
import { LedgerControls, LedgerTable } from "@/components/ledger-table";
import { Action, palette } from "@/components/table-ui";
import { router, Stack, useFocusEffect, type Href } from "expo-router";
import { useCallback, useState, useSyncExternalStore } from "react";
import { subscribeBinding, bindingRevision } from "@/cloud-binding";
import { ScrollView, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { Spacing } from "@/constants/theme";
import { useIPadLayout } from "@/hooks/use-ipad-layout";
import { APP_LOCALE } from "@/locale";
import { currentRoom } from "@/entry/current-room";
import { useSessionRepository } from "@/session/repository";
import { roomHistory } from "@/session/room-history";
import {
  formatBalance,
  resumeSession,
  sessionStatusLabel,
  type LedgerEmphasis,
} from "@/session/session";
import type { Session } from "@/session/types";

function HistoryScreen() {
  const repo = useSessionRepository();
  const { isWideLandscape } = useIPadLayout();
  const revision = useSyncExternalStore(
    subscribeBinding,
    bindingRevision,
    bindingRevision,
  );
  const [open, setOpen] = useState<Session | null>(null);
  const [archived, setArchived] = useState<Session[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [mode, setMode] = useState<LedgerEmphasis>("events");
  const [reverse, setReverse] = useState(false);

  const load = useCallback(() => {
    void revision;
    let live = true;
    Promise.all([repo.getOpen(), repo.listArchived()]).then(
      ([current, history]) => {
        if (!live) return;
        setOpen(current);
        setArchived(history);
      },
    );
    return () => {
      live = false;
    };
  }, [repo, revision]);

  useFocusEffect(load);

  const rows = roomHistory(open, archived);
  const player = currentRoom()?.role === "player";
  const selected = rows.find((session) => session.id === selectedId) ?? null;

  async function resume(session: Session) {
    if (session.status === "void") return;
    const current = await repo.getOpen();
    if (current && current.id !== session.id) {
      setNotice("請先完成現時牌局");
      return;
    }
    await repo.transition(
      resumeSession(session),
      (await repo.listArchived()).filter((s) => s.id !== session.id),
    );
    router.replace("/session" as Href);
  }

  async function remove(session: Session) {
    const current = await repo.getOpen();
    if (current?.id === session.id) {
      setNotice("進行中的牌局不能刪除");
      return;
    }
    await repo.deleteArchived(session.id);
    setSelectedId(null);
    const history = await repo.listArchived();
    setArchived(history);
  }

  const headerRow = (
    <View style={styles.headerRow}>
      <GlassBackButton
        label="返回牌局"
        onPress={() =>
          router.canGoBack() ? router.back() : router.replace("/session" as Href)
        }
      />
      <ThemedText accessibilityLanguage={APP_LOCALE} type="title">
        牌局紀錄
      </ThemedText>
    </View>
  );

  const sessionCards = rows.map((session) => {
    const isSelected = session.id === selectedId;
    return (
      <View
        key={session.id}
        style={[
          styles.sessionCard,
          isWideLandscape && isSelected && styles.sessionCardSelected,
        ]}
      >
        <ThemedText type="subtitle">{heading(session)}</ThemedText>
        <DataTable
          headers={["玩法", "狀態"]}
          widths={[200, 110]}
          rows={[[session.rules.name, sessionStatusLabel(session.status)]]}
        />
        <DataTable
          headers={["玩家", "累積分數"]}
          widths={[160, 150]}
          rows={session.players.map((p) => [
            p.name,
            formatBalance(p.balance),
          ])}
        />
        <Action
          icon={ChevronRight}
          label={isWideLandscape && isSelected ? "已選此牌局" : "查看牌局明細"}
          selected={isWideLandscape && isSelected}
          onPress={() => setSelectedId(session.id)}
        />
      </View>
    );
  });

  const detailContent = selected ? (
    <View style={styles.detail}>
      <ThemedText accessibilityLanguage={APP_LOCALE} type="subtitle">
        {heading(selected)}
      </ThemedText>
      <LedgerControls
        mode={mode}
        reverse={reverse}
        onMode={setMode}
        onReverse={setReverse}
      />
      <LedgerTable session={selected} mode={mode} reverse={reverse} />
      <View style={isWideLandscape ? styles.detailActionsLandscape : styles.detail}>
        {selected.status === "void" ? null : (
          <Action
            label="繼續牌局"
            primary
            disabled={player}
            onPress={() => resume(selected)}
            style={isWideLandscape ? { flex: 1 } : undefined}
          />
        )}
        <Action
          label="刪除"
          destructive
          disabled={player}
          onPress={() => remove(selected)}
          style={isWideLandscape ? { flex: 1 } : undefined}
        />
      </View>
    </View>
  ) : null;

  return (
    <ThemedView style={styles.screen}>
      <Stack.Screen options={{ title: "牌局紀錄" }} />
      {isWideLandscape ? (
        <View style={styles.splitShell}>
          <View style={styles.splitHeader}>
            {headerRow}
            {notice ? (
              <ThemedText
                accessibilityLanguage={APP_LOCALE}
                style={{ color: palette.negative }}
              >
                {notice}
              </ThemedText>
            ) : null}
          </View>
          <View style={styles.splitColumns}>
            <ScrollView
              contentInsetAdjustmentBehavior="automatic"
              style={styles.masterPane}
              contentContainerStyle={styles.paneContent}
            >
              {rows.length === 0 ? (
                <ThemedText accessibilityLanguage={APP_LOCALE}>未有牌局</ThemedText>
              ) : (
                sessionCards
              )}
            </ScrollView>
            <ScrollView
              contentInsetAdjustmentBehavior="automatic"
              style={styles.detailPane}
              contentContainerStyle={styles.paneContent}
            >
              {detailContent ?? (
                <View style={styles.emptyDetailCard}>
                  <History color={palette.muted} size={32} aria-hidden />
                  <ThemedText type="subtitle">未選擇牌局</ThemedText>
                  <ThemedText themeColor="textSecondary">
                    選擇左側牌局以查看明細
                  </ThemedText>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      ) : (
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={styles.content}
        >
          {headerRow}
          {notice ? (
            <ThemedText
              accessibilityLanguage={APP_LOCALE}
              style={{ color: palette.negative }}
            >
              {notice}
            </ThemedText>
          ) : null}
          {rows.length === 0 ? (
            <ThemedText accessibilityLanguage={APP_LOCALE}>未有牌局</ThemedText>
          ) : null}
          {sessionCards}
          {detailContent}
        </ScrollView>
      )}
    </ThemedView>
  );
}

function heading(session: Session): string {
  if (session.title) return session.title;
  return new Intl.DateTimeFormat("zh-Hant-HK", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(session.startedAt));
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
    padding: 24,
    gap: 16,
  },
  splitShell: {
    flex: 1,
    width: "100%",
    maxWidth: 1120,
    alignSelf: "center",
    paddingHorizontal: 24,
  },
  splitHeader: {
    paddingTop: 12,
    paddingBottom: 14,
    gap: 8,
  },
  splitColumns: {
    flex: 1,
    flexDirection: "row",
    gap: 20,
  },
  masterPane: {
    width: 380,
    flexGrow: 0,
  },
  detailPane: {
    flex: 1,
  },
  paneContent: {
    gap: 16,
    paddingBottom: 32,
  },
  detail: { gap: 16, paddingVertical: Spacing.two },
  detailActionsLandscape: {
    flexDirection: "row",
    gap: 12,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  sessionCard: {
    gap: 12,
    padding: 18,
    borderRadius: 24,
    borderCurve: "continuous",
    backgroundColor: palette.surface,
    boxShadow: "0 2px 12px rgba(0, 0, 0, 0.04)",
  },
  sessionCardSelected: {
    borderWidth: 2,
    borderColor: palette.primary,
  },
  emptyDetailCard: {
    alignItems: "center",
    justifyContent: "center",
    padding: 36,
    gap: 10,
    borderRadius: 24,
    borderCurve: "continuous",
    backgroundColor: palette.surface,
    boxShadow: "0 2px 12px rgba(0, 0, 0, 0.04)",
  },
});

export default withRoom(HistoryScreen);
