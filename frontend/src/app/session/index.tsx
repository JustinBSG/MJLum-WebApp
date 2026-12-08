import { withRoom } from "@/entry/room-gate";
import { DiceRoller } from "@/components/dice-roller";
import { DataTable } from "@/components/data-table";
import {
  GlassBackButton,
  GlassPillButton,
  GlassSurface,
} from "@/components/glass-surface";
import { LedgerControls, LedgerTable } from "@/components/ledger-table";
import { router, Stack, useFocusEffect, type Href } from "expo-router";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentRef,
  type ReactNode,
} from "react";
import {
  AccessibilityInfo,
  LayoutAnimation,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ChartNoAxesColumn,
  Dices,
  Ellipsis,
  Grid2X2,
  History,
  Home,
  Plus,
  Undo2,
  X,
  Wallet,
} from "lucide-react-native";
import { Action, palette } from "@/components/table-ui";
import { NumberField as TextInput } from "@/components/number-field";
import {
  SettlementSummary,
  StatisticsSummary,
} from "@/components/session-summary";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { Spacing } from "@/constants/theme";
import { useIPadLayout } from "@/hooks/use-ipad-layout";
import { useTheme } from "@/hooks/use-theme";
import { boundRoom, subscribeBinding, bindingRevision } from "@/cloud-binding";
import { roomMembers, subscribeMembers, roomDice } from "@/entry/room-data";
import { currentRoom } from "@/entry/current-room";
import { stayLabel, leftMemberIds } from "@/entry/stay";
import { cloudSaveFailure } from "@/entry/save-status";
import { APP_LOCALE } from "@/locale";
import { formatAmount, formatMultiplier, selfDrawAmount } from "@/rules/setup";
import { Score } from "@/score/score";
import type { DiceRoll } from "@/session/dice";
import {
  eligibleJackpotIds,
  formatWinPreview,
  previewWin,
  recordDraw,
  recordWin,
  splitJackpot,
  winRefusal,
} from "@/session/hand";
import { reviseEntry } from "@/session/history";
import { useSessionRepository } from "@/session/repository";
import { clearRoster, stageRoster } from "@/session/pending-roster";
import {
  addReserve,
  adjustScore,
  canRemovePlayer,
  compassLabel,
  compassWindForSeat,
  formatBalance,
  formatDealerBadge,
  formatStartDate,
  formatWind,
  markPoolTransfer,
  nextDealerId,
  removePlayer,
  reopenSession,
  resumeSession,
  seatedPlayerIds,
  selectDealer,
  sessionStatusLabel,
  setProgressDisplay,
  setSessionTitle,
  substitute,
  swapSeats,
  completeSession,
  pauseSession,
  redoLatest,
  undoLatest,
  voidSession,
  type LedgerEmphasis,
} from "@/session/session";
import type { Session } from "@/session/types";

type Panel =
  | "win"
  | "draw"
  | "swap"
  | "roster"
  | "dealer"
  | "undo"
  | "fresh"
  | "pool"
  | "split"
  | "settle"
  | "stats"
  | "dice"
  | "rules"
  | "life"
  | "revise"
  | "adjust"
  | "ledger"
  | null;
type Payer = "self-draw" | string | null;

function isPopup(panel: Panel): boolean {
  return (
    panel === "win" ||
    panel === "swap" ||
    panel === "roster" ||
    panel === "dealer" ||
    panel === "fresh" ||
    panel === "pool" ||
    panel === "split" ||
    panel === "dice" ||
    panel === "rules" ||
    panel === "life" ||
    panel === "revise" ||
    panel === "adjust"
  );
}

function SessionScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight, isWideLandscape } =
    useIPadLayout();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const lastScrollY = useRef(0);
  const [barMinimized, setBarMinimized] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [more, setMore] = useState(false);
  const [special, setSpecial] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const roomRevision = useSyncExternalStore(
    subscribeBinding,
    bindingRevision,
    bindingRevision,
  );
  const members = useSyncExternalStore(subscribeMembers, roomMembers, roomMembers);
  const leftNames = leftMemberIds({ members });
  const dice = roomDice();
  const shownDice = isShownDice(dice) ? dice : null;
  const repo = useSessionRepository();
  const [session, setSession] = useState<Session | null>(null);
  const [panel, setPanelState] = useState<Panel>(null);

  function setPanel(next: Panel) {
    setMore(false);
    setBarMinimized(false);
    lastScrollY.current = 0;
    setPanelState(next);
  }

  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (live) setReduceMotion(enabled);
      })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      (enabled) => setReduceMotion(enabled),
    );
    return () => {
      live = false;
      sub.remove();
    };
  }, []);

  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    lastScrollY.current = 0;
  }, [panel]);

  useEffect(() => {
    if (!savedNotice) return;
    const timer = setTimeout(() => setSavedNotice(null), 3000);
    return () => clearTimeout(timer);
  }, [savedNotice]);

  const [reserveName, setReserveName] = useState("");
  const [reservesOpen, setReservesOpen] = useState(false);
  const [incomingId, setIncomingId] = useState<string | null>(null);
  const [seatIndex, setSeatIndex] = useState<number | null>(null);
  const [substituteMode, setSubstituteMode] = useState<"inherit" | "split">(
    "split",
  );
  const [rosterPlayerId, setRosterPlayerId] = useState<string | null>(null);
  const [swapA, setSwapA] = useState<number | null>(null);
  const [swapB, setSwapB] = useState<number | null>(null);
  const [dealerId, setDealerId] = useState<string | null>(null);
  const [resetConsecutive, setResetConsecutive] = useState(true);
  const [restartWind, setRestartWind] = useState(false);
  const [reusePlayers, setReusePlayers] = useState(false);
  const [reuseRules, setReuseRules] = useState(false);
  const [freshNotice, setFreshNotice] = useState<string | null>(null);
  const [reverse, setReverse] = useState(false);
  const [emphasis, setEmphasis] = useState<LedgerEmphasis>("events");
  const [winnerId, setWinnerId] = useState<string | null>(null);
  const [fanText, setFanText] = useState("");
  const [payer, setPayer] = useState<Payer>(null);
  const [multi, setMulti] = useState(false);
  const [winnerIds, setWinnerIds] = useState<string[]>([]);
  const [selectedWinnerId, setSelectedWinnerId] = useState<string | null>(null);
  const [fans, setFans] = useState<Record<string, string>>({});
  const [falseWin, setFalseWin] = useState(false);
  const [falseWinAsSelfDraw, setFalseWinAsSelfDraw] = useState(false);
  const [discarderPaysSelfDraw, setDiscarderPaysSelfDraw] = useState(false);
  const [discarderPaysLoss, setDiscarderPaysLoss] = useState(false);
  const [winNotice, setWinNotice] = useState<string | null>(null);
  const [takeJackpot, setTakeJackpot] = useState(false);
  const [splitIds, setSplitIds] = useState<string[]>([]);

  const [lifeError, setLifeError] = useState<string | null>(null);
  const [sessionTitle, setSessionTitleText] = useState("");
  const [reviseId, setReviseId] = useState<string | null>(null);
  const [reviseFan, setReviseFan] = useState("");
  const [limitHand, setLimitHand] = useState(false);

  const [adjustPlayerId, setAdjustPlayerId] = useState<string | null>(null);
  const [adjustText, setAdjustText] = useState("");
  const [adjustNote, setAdjustNote] = useState("");

  useFocusEffect(
    useCallback(() => {
      void roomRevision;
      let live = true;
      repo.getOpen().then((open) => {
        if (!live) return;
        if (!open) {
          router.replace("/session/seat" as Href);
          return;
        }
        setSession(open);
        setMore(false);
        setPanelState((current) => (current === "dice" ? current : null));
      });
      return () => {
        live = false;
      };
    }, [repo, roomRevision]),
  );

  const playerLocked = currentRoom()?.role === "player";

  async function storeRecord(write: () => Promise<void>): Promise<boolean> {
    if (playerLocked) return false;
    const roomId = boundRoom()?.roomId;
    let saved = false;
    try {
      await write();
      saved = true;
    } catch (error) {
      if (cloudSaveFailure(error) !== "conflict") return false;
    }
    const active = boundRoom();
    if (!active || active.roomId !== roomId) return false;
    const kept = await active.sessions.getOpen();
    if (boundRoom() !== active) return false;
    setSession(kept);
    return saved;
  }

  async function persist(next: Session): Promise<boolean> {
    return storeRecord(() => repo.saveOpen(next));
  }

  function openPool() {
    setSplitIds([]);
    setPanel("pool");
  }

  async function confirmSplit() {
    if (!session || splitIds.length === 0) return;
    const next = splitJackpot(session, splitIds);
    if (next === session) return;
    setSplitIds([]);
    setPanel(null);
    await persist(next);
  }

  async function addNamedReserve() {
    if (!session) return;
    const member = members.find(
      (m) => m.userId === reserveName && m.leftAt === null,
    );
    if (!member || session.players.some((p) => p.accountId === member.userId))
      return;
    const added = addReserve(session, member.name);
    const newId = added.players.at(-1)?.id;
    const next = {
      ...added,
      players: added.players.map((p) =>
        p.id === newId ? { ...p, accountId: member.userId } : p,
      ),
    };
    if (next === session) return;
    setReserveName("");
    await persist(next);
  }

  async function confirmSwap() {
    if (!session || !incomingReserve || seatIndex === null) return;
    const next = substitute(
      session,
      incomingReserve.id,
      seatIndex,
      canInherit ? substituteMode : "split",
    );
    if (next === session) return;
    setIncomingId(null);
    setSeatIndex(null);
    setPanel(null);
    await persist(next);
  }

  async function confirmDealer() {
    if (!session || !dealerId) return;
    await persist(
      selectDealer(session, dealerId, resetConsecutive, restartWind),
    );
    setPanel(null);
  }

  async function confirmDraw() {
    if (!session) return;
    setPanel(null);
    if (await persist(recordDraw(session))) {
      setSavedNotice("已記錄這手流局。");
    }
  }

  async function confirmUndo() {
    if (!session) return;
    setPanel(null);
    await persist(undoLatest(session));
  }

  async function confirmRedo() {
    if (!session) return;
    await persist(redoLatest(session));
  }

  async function confirmRevise() {
    if (!session || !reviseId) return;
    const entry = session.ledger.find((item) => item.id === reviseId);
    if (!entry?.action || entry.action.type !== "win") {
      setLifeError(entry ? `未能重算「${entry.label}」` : "找不到這筆記錄");
      return;
    }
    const fan = readFan(reviseFan);
    if (fan === null) return;
    const revised = reviseEntry(session, reviseId, {
      type: "win",
      input: { ...entry.action.input, fan },
    });
    if ("error" in revised) {
      setLifeError(revised.error);
      return;
    }
    setLifeError(null);
    setPanel(null);
    await persist(revised.session);
  }

  async function confirmFresh(carry = false) {
    if (!session) return;
    const poolLeft = !Score.fromString(session.pool).equals(
      Score.fromString("0"),
    );
    if (poolLeft && !carry) {
      setFreshNotice(
        "彩池尚未分配。請先分配、明確轉入新局，或取消以繼續舊局。",
      );
      return;
    }
    setFreshNotice(null);
    const source = carry ? markPoolTransfer(session) : session;
    const carried = carry ? session.pool : "0";
    if (reusePlayers && reuseRules) {
      const next = reopenSession(source, new Date().toISOString(), carried);
      const { outboundPool: _pool, ...archived } = source;
      const saved = await storeRecord(async () => {
        const history = await repo.listArchived();
        await repo.transition(next, [
          ...history.filter((s) => s.id !== archived.id),
          archived,
        ]);
      });
      if (saved) setPanel(null);
      return;
    }
    const saved = await storeRecord(async () => {
      const history = await repo.listArchived();
      await repo.transition(
        null,
        [...history.filter((s) => s.id !== source.id), source],
        reuseRules ? session.rules : undefined,
      );
    });
    if (!saved) return;
    if (reusePlayers) stageRoster(session);
    else clearRoster();
    setPanel(null);
    router.replace(
      (reusePlayers
        ? "/rules"
        : reuseRules
          ? "/session/seat"
          : "/rules") as Href,
    );
  }

  function openDealer() {
    setDealerId(
      session?.dealerId ??
        session?.seats.find((seat) => seat.playerId)?.playerId ??
        null,
    );
    setResetConsecutive(true);
    setRestartWind(false);
    setPanel("dealer");
  }

  function openFresh() {
    setReusePlayers(false);
    setReuseRules(false);
    setFreshNotice(null);
    setPanel("fresh");
  }

  function openDice() {
    setPanel("dice");
  }

  function openWin() {
    setSpecial(false);
    setWinnerId(null);
    setFanText("");
    setPayer(null);
    setMulti(false);
    setWinnerIds([]);
    setSelectedWinnerId(null);
    setFans({});
    setFalseWin(false);
    setFalseWinAsSelfDraw(false);
    setDiscarderPaysSelfDraw(false);
    setDiscarderPaysLoss(false);
    setWinNotice(null);
    setTakeJackpot(false);
    setLimitHand(false);
    setPanel("win");
  }

  function toggleMulti() {
    if (multi) {
      setMulti(false);
      setWinNotice(null);
      if (selectedWinnerId) {
        setWinnerId(selectedWinnerId);
        setFanText(fans[selectedWinnerId] ?? "");
      }
      return;
    }
    if (discarderPaysSelfDraw || discarderPaysLoss) {
      setWinNotice("請先取消包付，先可以開一炮多響");
      return;
    }
    setWinNotice(null);
    setMulti(true);
    setLimitHand(false);
    setTakeJackpot(false);
    if (payer === "self-draw") setPayer(null);
    if (winnerId) {
      setWinnerIds([winnerId]);
      setSelectedWinnerId(winnerId);
      setFans({ [winnerId]: fanText });
    } else {
      setWinnerIds([]);
      setSelectedWinnerId(null);
    }
  }

  function chooseWinner(playerId: string) {
    if (!multi) {
      setWinnerId(playerId);
      if (payer === playerId) setPayer(null);
      return;
    }
    if (
      (discarderPaysSelfDraw || discarderPaysLoss) &&
      !winnerIds.includes(playerId)
    ) {
      setWinNotice("請先取消包付，先可以加入另一個贏家");
      return;
    }
    if (payer === playerId) setPayer(null);
    if (
      !winnerIds.includes(playerId) &&
      winnerIds.length >= (session?.seats.length ?? 4) - 1
    )
      return;
    setSelectedWinnerId(playerId);
    if (!winnerIds.includes(playerId)) setWinnerIds([...winnerIds, playerId]);
  }

  function toggleFalseWin() {
    if (!falseWin) {
      if (multi && selectedWinnerId) {
        setWinnerId(selectedWinnerId);
        setFanText(fans[selectedWinnerId] ?? "");
      }
      setMulti(false);
      setDiscarderPaysSelfDraw(false);
      setDiscarderPaysLoss(false);
      setTakeJackpot(false);
      setLimitHand(false);
    }
    setFalseWin((current) => !current);
  }

  function toggleLimitHand() {
    setLimitHand((current) => {
      if (!current) {
        setFalseWin(false);
        setMulti(false);
      }
      return !current;
    });
  }

  function toggleCoverSelfDraw() {
    if (multi) return;
    setWinNotice(null);
    setDiscarderPaysSelfDraw((current) => {
      if (!current) {
        setDiscarderPaysLoss(false);
        if (payer === "self-draw") setPayer(null);
      }
      return !current;
    });
  }

  function toggleCoverLoss() {
    if (multi) return;
    setWinNotice(null);
    setDiscarderPaysLoss((current) => {
      if (!current) {
        setDiscarderPaysSelfDraw(false);
        if (payer === "self-draw") setPayer(null);
      }
      return !current;
    });
  }

  async function confirmAdjust() {
    if (!session || !adjustPlayerId) return;
    const note = adjustNote.trim();
    if (note === "") return;
    let next;
    try {
      next = adjustScore(session, adjustPlayerId, adjustText, note);
    } catch {
      return;
    }
    if (next === session) return;
    setAdjustText("");
    setAdjustNote("");
    setPanel(null);
    await persist(next);
  }

  async function confirmWin() {
    if (!session) return;
    if (falseWin) {
      if (!winnerId) return;
      const fan = readFan(fanText);
      if (fan === null) return;
      const next = recordWin(session, {
        winnerId,
        fan,
        discarderId: null,
        falseWin: true,
        falseWinAsSelfDraw,
      });
      if (next === session) return;
      setPanel(null);
      if (await persist(next)) setSavedNotice("已記錄這手，分數已更新。");
      return;
    }
    if (payer === null) return;
    if (multi) {
      if (discarderPaysSelfDraw || discarderPaysLoss) return;
      if (!selectedWinnerId || payer === "self-draw") return;
      const fan = readFan(fans[selectedWinnerId] ?? "");
      if (fan === null) return;
      const also = winnerIds.flatMap((id) => {
        if (id === selectedWinnerId) return [];
        const value = readFan(fans[id] ?? "");
        return value === null ? [] : [{ playerId: id, fan: value }];
      });
      if (
        also.length !== winnerIds.filter((id) => id !== selectedWinnerId).length
      )
        return;
      const next = recordWin(session, {
        winnerId: selectedWinnerId,
        fan,
        discarderId: payer,
        also,
      });
      if (next === session) return;
      setPanel(null);
      if (await persist(next)) setSavedNotice("已記錄這手，分數已更新。");
      return;
    }
    if (!winnerId || payer === null) return;
    const fan = limitHand ? session.rules.maxFan : readFan(fanText);
    if (fan === null) return;
    const next = recordWin(session, {
      winnerId,
      fan,
      discarderId: payer === "self-draw" ? null : payer,
      discarderPaysSelfDraw,
      discarderPaysLoss,
      takeJackpot: session.rules.jackpotEnabled && takeJackpot,
      limitHand,
    });
    if (next === session) return;
    setPanel(null);
    if (await persist(next)) setSavedNotice("已記錄這手，分數已更新。");
  }

  const seated = session
    ? new Set(seatedPlayerIds(session))
    : new Set<string>();
  const reserves =
    session?.players.filter((player) => !seated.has(player.id)) ?? [];
  const activeReserves = reserves.filter((player) =>
    members.some(
      (member) => member.userId === player.accountId && member.leftAt === null,
    ),
  );
  const incomingReserve = activeReserves.find(
    (player) => player.id === incomingId,
  );
  const canInherit = Boolean(
    session?.seats.find((seat) => seat.index === seatIndex)?.playerId,
  );
  const previewWinnerId = multi ? selectedWinnerId : winnerId;
  const previewFan = limitHand
    ? (session?.rules.maxFan ?? null)
    : multi
      ? selectedWinnerId
        ? readFan(fans[selectedWinnerId] ?? "")
        : null
      : readFan(fanText);
  const also = multi
    ? winnerIds.flatMap((id) => {
        if (id === selectedWinnerId) return [];
        const value = readFan(fans[id] ?? "");
        return value === null ? [] : [{ playerId: id, fan: value }];
      })
    : [];
  const alsoComplete =
    !multi ||
    also.length === winnerIds.filter((id) => id !== selectedWinnerId).length;
  const winPreview =
    session &&
    previewWinnerId &&
    previewFan !== null &&
    alsoComplete &&
    (falseWin || payer !== null)
      ? previewWin(session, {
          winnerId: previewWinnerId,
          fan: previewFan,
          discarderId:
            falseWin || payer === "self-draw" || payer === null ? null : payer,
          also: falseWin ? [] : also,
          falseWin,
          falseWinAsSelfDraw,
          discarderPaysSelfDraw,
          discarderPaysLoss,
          takeJackpot:
            session.rules.jackpotEnabled && !falseWin && !multi && takeJackpot,
          limitHand,
        })
      : null;

  function compassCard(wind: "east" | "south" | "west" | "north") {
    if (!session) return null;
    const seat = session.seats.find(
      (item) => compassWindForSeat(session, item.index) === wind,
    );
    if (!seat) return null;
    const player = session.players.find((item) => item.id === seat.playerId);
    if (!player) {
      return (
        <View
          accessibilityLabel={`${compassLabel(wind)}，空位`}
          style={[styles.scoreCard, styles.compassCard, styles.compassVacant]}
        >
          <ThemedText
            type="small"
            themeColor="textSecondary"
            style={styles.compassCenter}
          >
            {compassLabel(wind)}
          </ThemedText>
          <ThemedText
            type="small"
            themeColor="textSecondary"
            style={styles.compassCenter}
          >
            空位
          </ThemedText>
        </View>
      );
    }
    const dealer = session.rules.trackDealer && player.id === session.dealerId;
    const scoreSign = Score.fromString(player.balance).compare(
      Score.fromString("0"),
    );
    return (
      <View
        accessibilityLabel={`${compassLabel(wind)}，${player.name}，${formatBalance(player.balance)}`}
        style={[
          styles.scoreCard,
          styles.compassCard,
          dealer && styles.compassDealer,
        ]}
      >
        {dealer ? (
          <ThemedText type="small" style={[styles.badge, styles.compassBadge]}>
            {formatDealerBadge(session.dealerMark)}
          </ThemedText>
        ) : null}
        <ThemedText
          type="small"
          themeColor="textSecondary"
          style={styles.compassCenter}
        >
          {compassLabel(wind)}
        </ThemedText>
        <ThemedText
          numberOfLines={1}
          style={[styles.compassName, styles.compassCenter]}
        >
          {player.name}
        </ThemedText>
        <ThemedText
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.5}
          style={[
            styles.score,
            styles.compassScore,
            styles.compassCenter,
            {
              color:
                scoreSign < 0
                  ? palette.negative
                  : scoreSign > 0
                    ? palette.positive
                    : palette.ink,
            },
          ]}
        >
          {formatBalance(player.balance)}
        </ThemedText>
      </View>
    );
  }

  const showTable =
    panel === null || panel === "draw" || panel === "undo" || isPopup(panel);

  const contentWidth = Math.min(720, windowWidth) - 32;
  const reservedHeight = insets.top + insets.bottom + 296;
  const availableCompassHeight = Math.max(240, windowHeight - reservedHeight);
  const maxTileHeight = Math.floor((availableCompassHeight - 24) / 3);
  const maxTileWidthFromHeight = Math.floor(maxTileHeight * (19 / 26));
  const maxTileWidthFromWidth = Math.floor(contentWidth * 0.28);
  const tileWidth = Math.max(
    84,
    Math.min(156, maxTileWidthFromWidth, maxTileWidthFromHeight),
  );
  const tileHeight = Math.round(tileWidth * (26 / 19));
  const needsTableScroll = tileHeight * 3 + 24 > availableCompassHeight + 12;
  const compassMaxWidth = Math.min(contentWidth, tileWidth * 3 + 180);

  const ipadAvailableHeight = Math.max(
    360,
    windowHeight - insets.top - insets.bottom - 148,
  );
  const ipadMaxTileHeight = Math.floor((ipadAvailableHeight - 24) / 3);
  const ipadTileWidth = Math.max(
    96,
    Math.min(148, Math.floor(ipadMaxTileHeight * (19 / 26))),
  );
  const ipadTileHeight = Math.round(ipadTileWidth * (26 / 19));
  const ipadCompassMaxWidth = Math.min(620, ipadTileWidth * 3 + 220);
  const ipadRailWidth = Math.min(
    380,
    Math.max(340, Math.round(windowWidth * 0.34)),
  );
  const latestLedger = session?.ledger[session.ledger.length - 1] ?? null;

  const activeTitle = showTable
    ? "現時牌局"
    : panel === "settle"
      ? "找數"
      : panel === "stats"
        ? "統計數據"
        : "詳細記錄";

  const topChromeActions = (
    <GlassSurface style={styles.topGlassGroup}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="主頁"
        onPress={() => router.replace("/table")}
        style={({ pressed }) => [
          styles.topGlassItem,
          pressed && { opacity: 0.75 },
        ]}
      >
        <Home size={18} color={palette.primary} aria-hidden />
        <ThemedText style={styles.topGlassText}>主頁</ThemedText>
      </Pressable>
      <View style={styles.topGlassDivider} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="更多"
        onPress={() => setMore(true)}
        style={({ pressed }) => [
          styles.topGlassItem,
          pressed && { opacity: 0.75 },
        ]}
      >
        <Ellipsis size={18} color={palette.primary} aria-hidden />
        <ThemedText style={styles.topGlassText}>更多</ThemedText>
      </Pressable>
    </GlassSurface>
  );

  function renderProgressToggle() {
    if (!session || !session.rules.trackDealer) return null;
    return (
      <GlassSurface
        elevated={false}
        style={styles.progressSwitchTrack}
        fallbackStyle={styles.progressSwitchFallback}
      >
        {(
          [
            ["wind", "圈風"],
            ["hand-count", "局數"],
          ] as const
        ).map(([modeKey, modeLabel]) => {
          const active = session.progressDisplay === modeKey;
          return (
            <Pressable
              key={modeKey}
              accessibilityRole="button"
              accessibilityState={{ selected: active, disabled: playerLocked }}
              disabled={playerLocked}
              onPress={() => persist(setProgressDisplay(session, modeKey))}
              style={({ pressed }) => [
                styles.progressSwitchChip,
                active && styles.progressSwitchChipActive,
                pressed && { opacity: 0.75 },
                playerLocked && { opacity: 0.5 },
              ]}
            >
              <ThemedText
                type="small"
                style={{
                  fontSize: 12,
                  lineHeight: 16,
                  fontWeight: active ? "700" : "500",
                  color: active ? palette.ink : palette.muted,
                }}
              >
                {modeLabel}
              </ThemedText>
            </Pressable>
          );
        })}
      </GlassSurface>
    );
  }

  function renderCompass(
    w: number,
    h: number,
    maxW: number,
    includeReserveSlot: boolean,
  ) {
    if (!session) return null;
    const showWindCenter =
      session.rules.trackDealer && session.progressDisplay === "wind";
    return (
      <View style={[styles.compass, { maxWidth: maxW }]}>
        <View style={styles.compassEnd}>
          <View style={{ width: w, height: h }}>{compassCard("north")}</View>
        </View>
        <View style={styles.compassMiddle}>
          <View style={{ width: w, height: h }}>{compassCard("west")}</View>
          <View style={styles.tableCenter}>
            <ThemedText style={styles.centerWind}>
              {showWindCenter
                ? formatWind(session.roundWind, session.seatWind)
                : `已完成 ${session.handCount} 手`}
            </ThemedText>
            {showWindCenter ? (
              <GlassSurface style={styles.centerWindsGlass}>
                {(
                  [
                    ["east", "東"],
                    ["south", "南"],
                    ["west", "西"],
                    ["north", "北"],
                  ] as const
                ).map(([wind, label]) => (
                  <View
                    key={wind}
                    style={[
                      styles.centerWindChip,
                      session.seatWind === wind && {
                        backgroundColor: palette.primary,
                      },
                    ]}
                  >
                    <ThemedText
                      type="small"
                      style={{
                        fontWeight: "700",
                        color:
                          session.seatWind === wind ? "#FFFFFF" : palette.muted,
                      }}
                    >
                      {label}
                    </ThemedText>
                  </View>
                ))}
              </GlassSurface>
            ) : null}
            {renderProgressToggle()}
            {session.rules.jackpotEnabled ? (
              panel === null && seated.size > 0 ? (
                <Choice
                  label={`彩池 ${formatBalance(session.pool)}`}
                  onPress={openPool}
                  selected={false}
                  disabled={playerLocked}
                  style={styles.centerChoice}
                />
              ) : (
                <ThemedText type="small">
                  {`彩池 ${formatBalance(session.pool)}`}
                </ThemedText>
              )
            ) : null}
          </View>
          <View style={{ width: w, height: h }}>{compassCard("east")}</View>
        </View>
        <View style={styles.compassSouth}>
          <View style={{ width: w, height: h }}>{compassCard("south")}</View>
          {includeReserveSlot ? (
            <View style={[styles.reserveSlot, { width: w }]}>
              <Action
                label={
                  reserves.length > 0 ? `未入座 (${reserves.length})` : "未入座"
                }
                onPress={() => setReservesOpen(true)}
                style={styles.reserveButton}
              />
            </View>
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <ThemedView style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />
      {savedNotice ? (
        <GlassSurface tintColor={palette.positiveTint} style={styles.noticeBar}>
          <ThemedText accessibilityLiveRegion="polite" style={styles.noticeText}>
            {savedNotice}
          </ThemedText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="關閉"
            hitSlop={8}
            onPress={() => setSavedNotice(null)}
          >
            <X color={palette.positive} size={18} aria-hidden />
          </Pressable>
        </GlassSurface>
      ) : null}
      {session && isWideLandscape ? (
        <View style={styles.ipadTopBar}>
          <View style={styles.ipadTopLeft}>
            <ThemedText type="title" numberOfLines={1}>
              {activeTitle}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {`${formatStartDate(session.startedAt)} · 第 ${session.handCount} 手 · ${sessionStatusLabel(session.status)}`}
            </ThemedText>
          </View>
          <GlassSurface style={styles.ipadTopTabs}>
            {SESSION_TABS.map((tab) => {
              const selected = showTable ? tab.key === null : panel === tab.key;
              return (
                <Pressable
                  key={tab.label}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  onPress={() => setPanel(tab.key)}
                  style={({ pressed }) => [
                    styles.ipadTopTabItem,
                    (selected || pressed) && {
                      backgroundColor: palette.selected,
                    },
                  ]}
                >
                  <tab.icon
                    size={17}
                    color={selected ? palette.primary : palette.muted}
                    aria-hidden
                  />
                  <ThemedText
                    numberOfLines={1}
                    style={{
                      fontSize: 14,
                      lineHeight: 18,
                      fontWeight: selected ? "700" : "600",
                      color: selected ? palette.primary : palette.muted,
                    }}
                  >
                    {tab.label}
                  </ThemedText>
                </Pressable>
              );
            })}
          </GlassSurface>
          <View style={styles.ipadTopRight}>{topChromeActions}</View>
        </View>
      ) : null}
      {session && isWideLandscape && showTable ? (
        <View
          style={[
            styles.ipadStageWrap,
            { paddingBottom: Math.max(16, insets.bottom) },
          ]}
        >
          <View style={styles.ipadStageRow}>
            <View style={styles.ipadCompassStage}>
              {session.pendingRules ? (
                <ThemedText
                  accessibilityLanguage={APP_LOCALE}
                  type="small"
                  style={{ color: palette.primary, fontWeight: "600" }}
                >{`下一手 ${session.pendingRules.name}`}</ThemedText>
              ) : null}
              {renderCompass(
                ipadTileWidth,
                ipadTileHeight,
                ipadCompassMaxWidth,
                false,
              )}
            </View>
            <View style={[styles.ipadRightRail, { width: ipadRailWidth }]}>
              <View style={styles.ipadRailCard}>
                {session.status === "playing" ? (
                  <>
                    <Action
                      label="食糊記分"
                      primary
                      icon={Plus}
                      disabled={playerLocked}
                      onPress={openWin}
                      style={{ minHeight: 58 }}
                    />
                    <View style={styles.decision}>
                      <Action
                        label="流局"
                        disabled={playerLocked}
                        onPress={() => setPanel("draw")}
                        style={styles.half}
                      />
                      <Action
                        label="還原"
                        icon={Undo2}
                        disabled={playerLocked || !session.ledger.length}
                        onPress={() => setPanel("undo")}
                        style={styles.half}
                      />
                    </View>
                  </>
                ) : session.status === "paused" ? (
                  <Action
                    label="繼續牌局"
                    primary
                    disabled={playerLocked}
                    onPress={() => persist(resumeSession(session))}
                  />
                ) : (
                  <ThemedText themeColor="textSecondary">
                    {`此牌局狀態：${sessionStatusLabel(session.status)}`}
                  </ThemedText>
                )}
              </View>

              <View style={styles.ipadRailCard}>
                <ThemedText style={styles.ipadCardHeading}>牌桌控制</ThemedText>
                <View style={styles.ipadControlGrid}>
                  <Action
                    label="換人"
                    disabled={playerLocked}
                    onPress={() => setPanel("swap")}
                    style={styles.ipadGridButton}
                  />
                  {session.rules.trackDealer ? (
                    <Action
                      label="莊家設定"
                      disabled={playerLocked}
                      onPress={openDealer}
                      style={styles.ipadGridButton}
                    />
                  ) : null}
                  <Action
                    label="新牌局"
                    disabled={playerLocked}
                    onPress={openFresh}
                    style={styles.ipadGridButton}
                  />
                  <Action
                    label={
                      reserves.length > 0
                        ? `未入座 (${reserves.length})`
                        : "未入座"
                    }
                    onPress={() => setReservesOpen(true)}
                    style={styles.ipadGridButton}
                  />
                </View>
              </View>

              <View style={styles.ipadRailCard}>
                <View style={styles.heading}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setPanel("rules")}
                    style={styles.ipadRulePill}
                  >
                    <ThemedText
                      type="smallBold"
                      style={{ color: palette.primary }}
                    >
                      {session.rules.name}
                    </ThemedText>
                  </Pressable>
                  {session.title ? (
                    <ThemedText
                      type="small"
                      themeColor="textSecondary"
                      numberOfLines={1}
                      style={{ flexShrink: 1 }}
                    >
                      {session.title}
                    </ThemedText>
                  ) : null}
                </View>
                {latestLedger ? (
                  <ThemedText
                    type="small"
                    themeColor="textSecondary"
                    numberOfLines={2}
                  >
                    {`最近：${latestLedger.label}`}
                  </ThemedText>
                ) : (
                  <ThemedText type="small" themeColor="textSecondary">
                    尚未有記分記錄
                  </ThemedText>
                )}
                <View style={styles.decision}>
                  <Action
                    label="擲骰"
                    icon={Dices}
                    onPress={openDice}
                    style={styles.half}
                  />
                  <Action
                    label="牌局紀錄"
                    icon={History}
                    onPress={() => router.push("/history" as Href)}
                    style={styles.half}
                  />
                </View>
              </View>
            </View>
          </View>
        </View>
      ) : null}
      {session && (!isWideLandscape || !showTable) ? (
        <ScrollView
          ref={scroll}
          bounces={!isWideLandscape && (!showTable || needsTableScroll)}
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          scrollEnabled={isWideLandscape || !showTable || needsTableScroll}
          scrollEventThrottle={16}
          onScroll={(event) => {
            if (showTable || isWideLandscape) return;
            const y = event.nativeEvent.contentOffset.y;
            const delta = y - lastScrollY.current;
            lastScrollY.current = y;
            if ((y <= 16 || delta < -10) && barMinimized) {
              if (!reduceMotion) {
                LayoutAnimation.configureNext(
                  LayoutAnimation.Presets.easeInEaseOut,
                );
              }
              setBarMinimized(false);
            } else if (y > 40 && delta > 10 && !barMinimized) {
              if (!reduceMotion) {
                LayoutAnimation.configureNext(
                  LayoutAnimation.Presets.easeInEaseOut,
                );
              }
              setBarMinimized(true);
            }
          }}
          style={styles.tableScroll}
          contentContainerStyle={
            showTable
              ? [styles.tableContent, { paddingBottom: needsTableScroll ? 16 : 8 }]
              : [
                  styles.content,
                  isWideLandscape && styles.contentLandscape,
                  {
                    paddingTop: isWideLandscape ? 8 : 20,
                    paddingBottom: (isWideLandscape ? 32 : 112) + insets.bottom,
                  },
                ]
          }
        >
          {!isWideLandscape ? (
            <View style={styles.heading}>
              {showTable ? (
                <>
                  <View style={{ flex: 1 }}>
                    <ThemedText type="title">現時牌局</ThemedText>
                  </View>
                  {topChromeActions}
                </>
              ) : (
                <>
                  <GlassBackButton label="牌桌" onPress={() => setPanel(null)} />
                  <View style={{ flex: 1 }}>
                    <ThemedText type="title">{activeTitle}</ThemedText>
                  </View>
                  <GlassPillButton
                    label="主頁"
                    icon={Home}
                    onPress={() => router.replace("/table")}
                  />
                </>
              )}
            </View>
          ) : null}
          {!isWideLandscape && showTable ? (
            <View style={styles.tableShortcuts}>
              <Action
                label="換人"
                disabled={playerLocked}
                onPress={() => setPanel("swap")}
                style={styles.tableShortcut}
              />
              {session.rules.trackDealer ? (
                <Action
                  label="莊家設定"
                  disabled={playerLocked}
                  onPress={openDealer}
                  style={styles.tableShortcut}
                />
              ) : null}
              <Action
                label="新牌局"
                disabled={playerLocked}
                onPress={openFresh}
                style={styles.tableShortcut}
              />
            </View>
          ) : null}
          {!isWideLandscape && showTable ? (
            <ThemedText type="small" themeColor="textSecondary">
              {`${formatStartDate(session.startedAt)} · 第 ${session.handCount} 手 · ${sessionStatusLabel(session.status)}`}
            </ThemedText>
          ) : null}
          {!isWideLandscape &&
          (panel === null || panel === "draw" || panel === "undo") ? (
            <>
              {session.pendingRules ? (
                <ThemedText
                  accessibilityLanguage={APP_LOCALE}
                  type="small"
                  style={{ color: palette.primary, fontWeight: "600" }}
                >{`下一手 ${session.pendingRules.name}`}</ThemedText>
              ) : null}

              {session.title ? (
                <ThemedText accessibilityLanguage={APP_LOCALE}>
                  {session.title}
                </ThemedText>
              ) : null}

              {renderCompass(tileWidth, tileHeight, compassMaxWidth, true)}
              {session.status === "paused" ? (
                <Action
                  label="繼續牌局"
                  primary
                  disabled={playerLocked}
                  onPress={() => persist(resumeSession(session))}
                />
              ) : null}
            </>
          ) : null}

          {panel === "win" ? (
            <Popup onClose={() => setPanel(null)}>
              <View style={styles.panel}>
                <ThemedText type="subtitle">邊位食糊？</ThemedText>
                <ThemedText themeColor="textSecondary">
                  揀玩家、選番數，再揀自摸或出銃者。
                </ThemedText>
                <View style={styles.row}>
                  {session.seats.map((seat) => {
                    const player = session.players.find(
                      (item) => item.id === seat.playerId,
                    );
                    if (!player) return null;
                    const chosen = multi
                      ? winnerIds.includes(player.id)
                      : winnerId === player.id;
                    return (
                      <Choice
                        key={player.id}
                        label={
                          multi && player.id === selectedWinnerId
                            ? `${player.name} · 番數`
                            : player.name
                        }
                        onPress={() => chooseWinner(player.id)}
                        selected={chosen}
                      />
                    );
                  })}
                </View>
                {multi && selectedWinnerId ? (
                  <Action
                    label="移除此贏家"
                    onPress={() => {
                      const next = winnerIds.filter(
                        (id) => id !== selectedWinnerId,
                      );
                      setWinnerIds(next);
                      setSelectedWinnerId(next[0] ?? null);
                    }}
                  />
                ) : null}
                {!limitHand ? (
                  <View accessibilityLabel="選擇番數" style={styles.row}>
                    {session.rules.rows
                      .filter(
                        (row) =>
                          row.fan >= session.rules.minFan &&
                          row.fan <= session.rules.maxFan,
                      )
                      .map((row) => (
                        <Action
                          key={row.fan}
                          label={`${row.fan}番`}
                          selected={previewFan === row.fan}
                          onPress={() => {
                            if (multi && selectedWinnerId)
                              setFans((current) => ({
                                ...current,
                                [selectedWinnerId]: String(row.fan),
                              }));
                            else setFanText(String(row.fan));
                          }}
                        />
                      ))}
                  </View>
                ) : null}
                {!falseWin ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    揀自摸，或選出銃玩家。
                  </ThemedText>
                ) : null}
                {falseWin ||
                multi ||
                discarderPaysSelfDraw ||
                discarderPaysLoss ? null : (
                  <Choice
                    label="自摸"
                    onPress={() => setPayer("self-draw")}
                    selected={payer === "self-draw"}
                  />
                )}
                {session.rules.jackpotEnabled && !multi && !falseWin ? (
                  <Choice
                    label={`領取彩池 ${takeJackpot ? "開" : "關"}`}
                    onPress={() => setTakeJackpot((value) => !value)}
                    selected={takeJackpot}
                  />
                ) : null}
                {session.seats.map((seat) => {
                  const player = session.players.find(
                    (item) => item.id === seat.playerId,
                  );
                  const blocked = multi
                    ? winnerIds.includes(player?.id ?? "")
                    : player?.id === winnerId;
                  if (!player || blocked || falseWin) return null;
                  return (
                    <Choice
                      key={`discard-${player.id}`}
                      label={`出銃者 ${player.name}`}
                      onPress={() => setPayer(player.id)}
                      selected={payer === player.id}
                    />
                  );
                })}
                <Action
                  label={special ? "收起特殊規則" : "特殊規則・多響、包付、詐糊"}
                  onPress={() => setSpecial((v) => !v)}
                  selected={special}
                />
                {special ? (
                  <View style={{ gap: 8 }}>
                    <Choice
                      label={`詐糊 ${falseWin ? "開" : "關"}`}
                      onPress={toggleFalseWin}
                      selected={falseWin}
                    />
                    <Choice
                      label={`例牌 ${limitHand ? "開" : "關"}`}
                      onPress={toggleLimitHand}
                      selected={limitHand}
                    />
                    {limitHand ? (
                      <ThemedText type="small">{`按滿糊 ${session.rules.maxFan} 番計算`}</ThemedText>
                    ) : null}
                    {falseWin ? (
                      <Choice
                        label={`詐糊賠位自摸 ${falseWinAsSelfDraw ? "開" : "關"}`}
                        onPress={() => setFalseWinAsSelfDraw((v) => !v)}
                        selected={falseWinAsSelfDraw}
                      />
                    ) : (
                      <>
                        <Choice
                          label={`一炮多響 ${multi ? "開" : "關"}`}
                          onPress={toggleMulti}
                          selected={multi}
                        />
                        <Choice
                          label={`出銃者包自摸 ${discarderPaysSelfDraw ? "開" : "關"}`}
                          onPress={toggleCoverSelfDraw}
                          selected={discarderPaysSelfDraw}
                          disabled={multi}
                        />
                        <Choice
                          label={`出銃者包輸 ${discarderPaysLoss ? "開" : "關"}`}
                          onPress={toggleCoverLoss}
                          selected={discarderPaysLoss}
                          disabled={multi}
                        />
                      </>
                    )}
                  </View>
                ) : null}

                {session &&
                winRefusal(session.rules, [
                  previewFan ?? NaN,
                  ...also.map((item) => item.fan),
                ]) ? (
                  <ThemedText accessibilityLanguage={APP_LOCALE}>
                    番數不足
                  </ThemedText>
                ) : null}
                {session.rules.paymentMode === "half-discard" &&
                (discarderPaysSelfDraw || discarderPaysLoss) ? (
                  <ThemedText accessibilityLanguage={APP_LOCALE}>
                    本手包付，半銃分攤不適用
                  </ThemedText>
                ) : null}
                {discarderPaysSelfDraw && discarderPaysLoss ? (
                  <ThemedText accessibilityLanguage={APP_LOCALE}>
                    包自摸同包輸不能同時開
                  </ThemedText>
                ) : null}
                {multi ? (
                  <ThemedText accessibilityLanguage={APP_LOCALE}>
                    {winnerIds.length < 2
                      ? "多響請選至少兩位贏家，並分別填寫番數。"
                      : "一炮多響未支援包自摸或包輸"}
                  </ThemedText>
                ) : null}
                {winNotice ? (
                  <ThemedText accessibilityLanguage={APP_LOCALE}>
                    {winNotice}
                  </ThemedText>
                ) : null}
                {limitHand && (falseWin || multi) ? (
                  <ThemedText accessibilityLanguage={APP_LOCALE}>
                    例牌未支援詐糊或一炮多響
                  </ThemedText>
                ) : null}
                <View style={styles.preview} accessibilityLiveRegion="polite">
                  <ThemedText style={{ fontWeight: "700" }}>本手預覽</ThemedText>
                  {winPreview ? (
                    formatWinPreview(winPreview).map((line) => (
                      <ThemedText accessibilityLanguage={APP_LOCALE} key={line}>
                        {line.replaceAll("Jackpot", "彩池")}
                      </ThemedText>
                    ))
                  ) : (
                    <ThemedText themeColor="textSecondary">
                      請選玩家、番數，以及自摸或出銃者。
                    </ThemedText>
                  )}
                  {winPreview?.deltas.map((delta) => (
                    <View key={delta.playerId} style={styles.heading}>
                      <ThemedText>
                        {
                          session.players.find((p) => p.id === delta.playerId)
                            ?.name
                        }
                      </ThemedText>
                      <ThemedText style={{ fontWeight: "700" }}>
                        {formatBalance(delta.delta)}
                      </ThemedText>
                    </View>
                  ))}
                </View>
                <View style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <ThemedText type="small" themeColor="textSecondary">
                      {falseWin ? "罰則總額" : "本手淨變動"}
                    </ThemedText>
                    <ThemedText
                      style={{
                        fontSize: 24,
                        fontWeight: "700",
                        fontVariant: ["tabular-nums"],
                      }}
                    >
                      {winPreview ? formatBalance(winPreview.total) : "—"}
                    </ThemedText>
                  </View>
                </View>
                <View style={styles.decision}>
                  <Action
                    label="確認記分"
                    primary
                    disabled={
                      playerLocked || !winPreview || (multi && winnerIds.length < 2)
                    }
                    onPress={confirmWin}
                    style={styles.half}
                  />
                  <Choice
                    label="取消"
                    onPress={() => setPanel(null)}
                    selected={false}
                    style={styles.half}
                  />
                </View>
              </View>
            </Popup>
          ) : null}

          {panel === "pool" ? (
            <Popup onClose={() => setPanel(null)}>
              <View style={styles.panel}>
                <ThemedText accessibilityLanguage={APP_LOCALE}>
                  請選擇
                </ThemedText>
                <Choice
                  label="平分彩池"
                  onPress={() => setPanel("split")}
                  selected={false}
                />
                <Choice
                  label="取消"
                  onPress={() => setPanel(null)}
                  selected={false}
                />
              </View>
            </Popup>
          ) : null}

          {panel === "split" && session ? (
            <Popup onClose={() => setPanel(null)}>
              <View style={styles.panel}>
                <ThemedText accessibilityLanguage={APP_LOCALE}>
                  平分給哪些玩家？
                </ThemedText>
                {session.players
                  .filter((player) =>
                    eligibleJackpotIds(session).includes(player.id),
                  )
                  .map((player) => (
                    <Choice
                      key={player.id}
                      label={player.name}
                      onPress={() =>
                        setSplitIds((current) =>
                          current.includes(player.id)
                            ? current.filter((id) => id !== player.id)
                            : [...current, player.id],
                        )
                      }
                      selected={splitIds.includes(player.id)}
                    />
                  ))}
                <View style={styles.decision}>
                  <Choice
                    label="確定"
                    onPress={confirmSplit}
                    selected={false}
                    disabled={playerLocked}
                    style={styles.half}
                  />
                  <Choice
                    label="取消"
                    onPress={() => setPanel(null)}
                    selected={false}
                    style={styles.half}
                  />
                </View>
              </View>
            </Popup>
          ) : null}

          {panel === "rules" ? (
            <Popup onClose={() => setPanel(null)}>
              <View style={{ gap: 20 }}>
                <DataTable
                  headers={["設定", "內容"]}
                  widths={[150, 180]}
                  rows={[
                    ["玩法", session.rules.name],
                    ["人數", session.seats.length + "人麻雀"],
                    [
                      "派彩",
                      session.rules.paymentMode === "full-discard"
                        ? "全銃"
                        : "半銃",
                    ],
                    ["起糊", session.rules.minFan + "番"],
                    ["滿糊", session.rules.maxFan + "番"],
                    [
                      "自摸倍數",
                      "×" + formatMultiplier(session.rules.multiplier),
                    ],
                    ["彩池", session.rules.jackpotEnabled ? "開啟" : "關閉"],
                    ["流局供款", formatAmount(session.rules.jackpotContribution)],
                    [
                      "紀錄莊家及圈風",
                      session.rules.trackDealer ? "開啟" : "關閉",
                    ],
                    [
                      "流局時過莊",
                      session.rules.passDealerOnDraw ? "開啟" : "關閉",
                    ],
                  ]}
                />
                <DataTable
                  headers={["番數", "食糊分數", "自摸分數"]}
                  widths={[70, 120, 120]}
                  rows={session.rules.rows.map((row) => [
                    row.fan,
                    formatAmount(row.ordinary),
                    formatAmount(selfDrawAmount(session.rules, row.fan)),
                  ])}
                />
                <Choice
                  label="改下一手玩法"
                  selected={false}
                  disabled={playerLocked}
                  onPress={() => router.push("/rules")}
                />
                <Choice
                  label="關閉"
                  selected={false}
                  onPress={() => setPanel(null)}
                />
              </View>
            </Popup>
          ) : null}

          {panel === "adjust" && session ? (
            <Popup onClose={() => setPanel(null)}>
              <View style={styles.panel}>
                <ThemedText type="subtitle" accessibilityLanguage={APP_LOCALE}>
                  調分
                </ThemedText>
                <ThemedText
                  themeColor="textSecondary"
                  accessibilityLanguage={APP_LOCALE}
                >
                  只改這個人的分數，不改食糊、莊家或彩池。這是獨立更正，不是相沖結算。
                </ThemedText>
                {session.players.map((player) => (
                  <Choice
                    key={player.id}
                    label={player.name}
                    onPress={() => setAdjustPlayerId(player.id)}
                    selected={adjustPlayerId === player.id}
                  />
                ))}
                <TextInput
                  accessibilityLabel="調分金額"
                  accessibilityLanguage={APP_LOCALE}
                  onChangeText={setAdjustText}
                  placeholder="金額，例如 -4 或 3/2"
                  placeholderTextColor={theme.textSecondary}
                  style={[styles.input, { color: theme.text }]}
                  value={adjustText}
                />
                <TextInput
                  accessibilityLabel="調分原因"
                  accessibilityLanguage={APP_LOCALE}
                  onChangeText={setAdjustNote}
                  placeholder="原因"
                  placeholderTextColor={theme.textSecondary}
                  style={[styles.input, { color: theme.text }]}
                  value={adjustNote}
                />
                <View style={styles.decision}>
                  <Choice
                    label="確定"
                    onPress={confirmAdjust}
                    selected={false}
                    disabled={playerLocked}
                    style={styles.half}
                  />
                  <Choice
                    label="取消"
                    onPress={() => setPanel(null)}
                    selected={false}
                    style={styles.half}
                  />
                </View>
              </View>
            </Popup>
          ) : null}

          {panel === "settle" ? (
            <SettlementSummary
              session={session}
              poolLocked={playerLocked}
              onPool={() => {
                setSplitIds([]);
                setPanel("split");
              }}
            />
          ) : null}
          {panel === "stats" ? <StatisticsSummary session={session} /> : null}

          {panel === "dice" ? (
            <Popup onClose={() => setPanel(null)}>
              <DiceRoller
                readOnly={playerLocked}
                shown={shownDice}
                onClose={() => setPanel(null)}
              />
            </Popup>
          ) : null}

          {panel === "swap" ? (
            <Popup onClose={() => setPanel(null)}>
              <View style={{ gap: 16 }}>
                <View style={styles.panel}>
                  <View style={styles.heading}>
                    <ThemedText accessibilityRole="header" type="subtitle">
                      在座玩家
                    </ThemedText>
                    <ThemedText
                      type="small"
                      style={styles.badge}
                    >{`${session.seats.length} 位`}</ThemedText>
                  </View>
                  <ThemedText type="small" themeColor="textSecondary">
                    揀要換出嘅玩家，再按一次可取消。
                  </ThemedText>
                  <View style={styles.row}>
                    {session.seats.map((seat) => {
                      const player = session.players.find(
                        (item) => item.id === seat.playerId,
                      );
                      return (
                        <Choice
                          key={seat.index}
                          label={`座位 ${seat.index + 1} · ${player?.name ?? "空位"}`}
                          onPress={() => {
                            if (!player) setSubstituteMode("split");
                            setSeatIndex((current) =>
                              current === seat.index ? null : seat.index,
                            );
                          }}
                          selected={seatIndex === seat.index}
                        />
                      );
                    })}
                  </View>
                </View>
                <View style={styles.panel}>
                  <View style={styles.heading}>
                    <ThemedText accessibilityRole="header" type="subtitle">
                      未入座玩家
                    </ThemedText>
                    <ThemedText
                      type="small"
                      style={styles.badge}
                    >{`${activeReserves.length} 位`}</ThemedText>
                  </View>
                  <ThemedText type="small" themeColor="textSecondary">
                    揀要換入嘅玩家，再按一次可取消。
                  </ThemedText>
                  {activeReserves.length > 0 ? (
                    <View style={styles.row}>
                      {activeReserves.map((player) => (
                        <Choice
                          key={player.id}
                          label={`${player.name} · ${stayLabel(leftNames.has(player.accountId ?? ""))}`}
                          onPress={() =>
                            setIncomingId((current) =>
                              current === player.id ? null : player.id,
                            )
                          }
                          selected={incomingId === player.id}
                        />
                      ))}
                    </View>
                  ) : (
                    <ThemedText
                      type="small"
                      themeColor="textSecondary"
                      style={styles.emptyReserve}
                    >
                      未有未入座玩家，可喺下方加入。
                    </ThemedText>
                  )}
                  <View style={styles.addReserve}>
                    <ThemedText type="small" style={{ fontWeight: "600" }}>
                      加入未入座玩家
                    </ThemedText>
                    <View style={styles.row}>
                      {members
                        .filter(
                          (m) =>
                            m.leftAt === null &&
                            !session.players.some(
                              (p) => p.accountId === m.userId,
                            ),
                        )
                        .map((m) => (
                          <Choice
                            key={m.userId}
                            label={m.name}
                            selected={reserveName === m.userId}
                            disabled={playerLocked}
                            onPress={() =>
                              setReserveName((id) =>
                                id === m.userId ? "" : m.userId,
                              )
                            }
                          />
                        ))}
                    </View>
                    <Choice
                      label="加入玩家"
                      onPress={addNamedReserve}
                      selected={false}
                      disabled={playerLocked || reserveName === ""}
                    />
                  </View>
                </View>
                <Choice
                  label="繼承紀錄同分"
                  onPress={() => setSubstituteMode("inherit")}
                  selected={canInherit && substituteMode === "inherit"}
                  disabled={!canInherit}
                />
                <Choice
                  label="分開計分"
                  onPress={() => setSubstituteMode("split")}
                  selected={!canInherit || substituteMode === "split"}
                />
                <View style={styles.decision}>
                  <Action
                    label="確認換人"
                    primary
                    onPress={confirmSwap}
                    disabled={
                      playerLocked || !incomingReserve || seatIndex === null
                    }
                    style={styles.half}
                  />
                  <Choice
                    label="取消"
                    onPress={() => setPanel(null)}
                    selected={false}
                    style={styles.half}
                  />
                </View>
              </View>
            </Popup>
          ) : null}

          {panel === "roster" && session ? (
            <Popup onClose={() => setPanel(null)}>
              <View style={styles.panel}>
                <ThemedText type="subtitle" accessibilityLanguage={APP_LOCALE}>
                  玩家
                </ThemedText>
                {session.players.map((player) => (
                  <Choice
                    key={player.id}
                    label={`${player.name}${canRemovePlayer(session, player.id) ? " · 可移除" : ""}`}
                    onPress={() => {
                      const deselect = rosterPlayerId === player.id;
                      setRosterPlayerId(deselect ? null : player.id);
                    }}
                    selected={rosterPlayerId === player.id}
                  />
                ))}
                <ThemedText type="small" themeColor="textSecondary">
                  名稱請由玩家在帳戶設定更改。
                </ThemedText>
                <View style={styles.row}>
                  <Action
                    label="移除"
                    destructive
                    disabled={
                      playerLocked ||
                      rosterPlayerId === null ||
                      !canRemovePlayer(session, rosterPlayerId)
                    }
                    onPress={() => {
                      if (!rosterPlayerId) return;
                      const next = removePlayer(session, rosterPlayerId);
                      if (next === session) return;
                      setRosterPlayerId(null);
                      persist(next);
                    }}
                  />
                </View>
                <ThemedText type="subtitle" accessibilityLanguage={APP_LOCALE}>
                  換位
                </ThemedText>
                {session.seats.map((seat) => {
                  const player = session.players.find(
                    (item) => item.id === seat.playerId,
                  );
                  return (
                    <Choice
                      key={seat.index}
                      label={`${seat.index + 1} ${player?.name ?? "空位"}`}
                      onPress={() => {
                        if (swapA === seat.index) {
                          setSwapA(swapB);
                          setSwapB(null);
                          return;
                        }
                        if (swapB === seat.index) {
                          setSwapB(null);
                          return;
                        }
                        if (
                          swapA === null ||
                          (swapA !== null && swapB !== null)
                        ) {
                          setSwapA(seat.index);
                          setSwapB(null);
                          return;
                        }
                        setSwapB(seat.index);
                      }}
                      selected={swapA === seat.index || swapB === seat.index}
                    />
                  );
                })}
                {swapA !== null && swapB !== null ? (
                  <ThemedText accessibilityLanguage={APP_LOCALE}>
                    {`過莊會到 ${session.players.find((player) => player.id === nextDealerId(swapSeats(session, swapA, swapB)))?.name ?? ""}`}
                  </ThemedText>
                ) : null}
                <View style={styles.decision}>
                  <Choice
                    label="換位"
                    disabled={playerLocked || swapA === null || swapB === null}
                    style={styles.half}
                    onPress={() => {
                      if (swapA === null || swapB === null) return;
                      const next = swapSeats(session, swapA, swapB);
                      if (next === session) return;
                      setSwapA(null);
                      setSwapB(null);
                      persist(next);
                    }}
                    selected={false}
                  />
                  <Choice
                    label="取消"
                    onPress={() => setPanel(null)}
                    selected={false}
                    style={styles.half}
                  />
                </View>
              </View>
            </Popup>
          ) : null}

          {panel === "dealer" ? (
            <Popup onClose={() => setPanel(null)}>
              <View style={styles.panel}>
                <ThemedText type="subtitle" accessibilityLanguage={APP_LOCALE}>
                  莊家設定
                </ThemedText>
                {session.seats.map((seat) => {
                  const player = session.players.find(
                    (item) => item.id === seat.playerId,
                  );
                  if (!player) return null;
                  return (
                    <Choice
                      key={player.id}
                      label={player.name}
                      onPress={() => setDealerId(player.id)}
                      selected={dealerId === player.id}
                    />
                  );
                })}
                <Choice
                  label={`重置連莊數 ${resetConsecutive ? "開" : "關"}`}
                  onPress={() => setResetConsecutive((value) => !value)}
                  selected={resetConsecutive}
                />
                <Choice
                  label={`重新開始計算圈風 ${restartWind ? "開" : "關"}`}
                  onPress={() => setRestartWind((value) => !value)}
                  selected={restartWind}
                />
                <View style={styles.decision}>
                  <Choice
                    label="確定"
                    onPress={confirmDealer}
                    selected={false}
                    disabled={playerLocked}
                    style={styles.half}
                  />
                  <Choice
                    label="取消"
                    onPress={() => setPanel(null)}
                    selected={false}
                    style={styles.half}
                  />
                </View>
              </View>
            </Popup>
          ) : null}

          {panel === "life" ? (
            <Popup onClose={() => setPanel(null)}>
              <View style={styles.panel}>
                <ThemedText type="subtitle" accessibilityLanguage={APP_LOCALE}>
                  牌局
                </ThemedText>
                {lifeError ? (
                  <ThemedText
                    style={{ color: palette.negative }}
                    accessibilityLanguage={APP_LOCALE}
                  >
                    {lifeError}
                  </ThemedText>
                ) : null}
                <TextInput
                  accessibilityLabel="牌局名稱"
                  accessibilityLanguage={APP_LOCALE}
                  onChangeText={setSessionTitleText}
                  placeholder="牌局名稱"
                  placeholderTextColor={theme.textSecondary}
                  style={[styles.input, { color: theme.text }]}
                  value={sessionTitle}
                />
                <Choice
                  label="儲存名稱"
                  onPress={() => persist(setSessionTitle(session, sessionTitle))}
                  selected={false}
                  disabled={playerLocked}
                />
                <Choice
                  label="暫停"
                  onPress={() =>
                    persist(pauseSession(session)).then(() => setPanel(null))
                  }
                  selected={false}
                  disabled={playerLocked}
                />
                <Choice
                  label="完成"
                  disabled={playerLocked}
                  onPress={async () => {
                    if (playerLocked) return;
                    const next = completeSession(session);
                    if (next === session) {
                      setLifeError("彩池尚未分配");
                      return;
                    }
                    const saved = await storeRecord(async () => {
                      await repo.transition(null, [
                        ...(await repo.listArchived()).filter(
                          (s) => s.id !== next.id,
                        ),
                        next,
                      ]);
                    });
                    if (saved) router.replace("/history" as Href);
                  }}
                  selected={false}
                />
                <Action
                  label="作廢"
                  destructive
                  disabled={playerLocked}
                  onPress={async () => {
                    if (playerLocked) return;
                    const saved = await storeRecord(async () => {
                      const next = voidSession(session);
                      await repo.transition(null, [
                        ...(await repo.listArchived()).filter(
                          (s) => s.id !== next.id,
                        ),
                        next,
                      ]);
                    });
                    if (saved) router.replace("/history" as Href);
                  }}
                />
                <Choice
                  label="取消"
                  onPress={() => setPanel(null)}
                  selected={false}
                />
              </View>
            </Popup>
          ) : null}

          {panel === "revise" ? (
            <Popup onClose={() => setPanel(null)}>
              <View style={styles.panel}>
                <ThemedText type="subtitle" accessibilityLanguage={APP_LOCALE}>
                  修改記錄
                </ThemedText>
                {lifeError ? (
                  <ThemedText
                    style={{ color: palette.negative }}
                    accessibilityLanguage={APP_LOCALE}
                  >
                    {lifeError}
                  </ThemedText>
                ) : null}
                {session.ledger.map((entry) => (
                  <Choice
                    key={entry.id}
                    label={entry.label}
                    onPress={() => {
                      setReviseId(entry.id);
                      setReviseFan(
                        entry.action?.type === "win"
                          ? String(entry.action.input.fan)
                          : "",
                      );
                      setLifeError(null);
                    }}
                    selected={reviseId === entry.id}
                  />
                ))}
                <TextInput
                  accessibilityLabel="番數"
                  accessibilityLanguage={APP_LOCALE}
                  keyboardType="number-pad"
                  onChangeText={setReviseFan}
                  placeholder="番數"
                  placeholderTextColor={theme.textSecondary}
                  style={[styles.input, { color: theme.text }]}
                  value={reviseFan}
                />
                <View style={styles.decision}>
                  <Choice
                    label="確定"
                    onPress={confirmRevise}
                    selected={false}
                    disabled={playerLocked}
                    style={styles.half}
                  />
                  <Choice
                    label="取消"
                    onPress={() => setPanel(null)}
                    selected={false}
                    style={styles.half}
                  />
                </View>
              </View>
            </Popup>
          ) : null}

          {panel === "fresh" ? (
            <Popup onClose={() => setPanel(null)}>
              <View style={styles.panel}>
                <ThemedText type="subtitle" accessibilityLanguage={APP_LOCALE}>
                  新牌局
                </ThemedText>
                {freshNotice ? (
                  <ThemedText accessibilityLanguage={APP_LOCALE}>
                    {freshNotice}
                  </ThemedText>
                ) : null}
                {freshNotice ? (
                  <View style={styles.row}>
                    <Choice
                      label="分配"
                      onPress={() => {
                        setFreshNotice(null);
                        setSplitIds([]);
                        setPanel("split");
                      }}
                      selected={false}
                    />
                    <Choice
                      label="轉入新局"
                      disabled={playerLocked}
                      onPress={() => confirmFresh(true)}
                      selected={false}
                    />
                    <Choice
                      label="繼續舊局"
                      onPress={() => {
                        setFreshNotice(null);
                        setPanel(null);
                      }}
                      selected={false}
                    />
                  </View>
                ) : null}
                <Choice
                  label={`沿用現有玩家 ${reusePlayers ? "開" : "關"}`}
                  onPress={() => setReusePlayers((value) => !value)}
                  selected={reusePlayers}
                />
                <Choice
                  label={`沿用現時玩法 ${reuseRules ? "開" : "關"}`}
                  onPress={() => setReuseRules((value) => !value)}
                  selected={reuseRules}
                />
                <View style={styles.decision}>
                  <Choice
                    label="確定"
                    onPress={() => confirmFresh(false)}
                    selected={false}
                    disabled={playerLocked}
                    style={styles.half}
                  />
                  <Choice
                    label="取消"
                    onPress={() => setPanel(null)}
                    selected={false}
                    style={styles.half}
                  />
                </View>
              </View>
            </Popup>
          ) : null}

          {panel === "ledger" ? (
            <>
              {isWideLandscape ? (
                <View style={styles.ledgerToolbarLandscape}>
                  <ThemedText themeColor="textSecondary">
                    按手次顯示各人事件與分數變化
                  </ThemedText>
                  <View style={styles.ledgerControlsLandscape}>
                    <LedgerControls
                      mode={emphasis}
                      reverse={reverse}
                      onMode={setEmphasis}
                      onReverse={setReverse}
                    />
                  </View>
                </View>
              ) : (
                <>
                  <View style={styles.ledgerIntro}>
                    <ThemedText themeColor="textSecondary">
                      按手次顯示各人事件與分數變化
                    </ThemedText>
                    <History size={24} color={palette.primary} aria-hidden />
                  </View>
                  <LedgerControls
                    mode={emphasis}
                    reverse={reverse}
                    onMode={setEmphasis}
                    onReverse={setReverse}
                  />
                </>
              )}
              <LedgerTable
                session={session}
                mode={emphasis}
                reverse={reverse}
              />
            </>
          ) : null}
        </ScrollView>
      ) : null}
      {panel === "draw" ? (
        <Popup onClose={() => setPanel(null)}>
          <ThemedText type="subtitle">確認這手流局？</ThemedText>
          <ThemedText>
            {session?.rules.passDealerOnDraw
              ? "流局後會過莊。"
              : "流局後會留莊。"}
          </ThemedText>
          <View style={styles.decision}>
            <Action
              label="確認流局"
              primary
              disabled={playerLocked}
              onPress={confirmDraw}
              style={styles.half}
            />
            <Action
              label="取消"
              onPress={() => setPanel(null)}
              style={styles.half}
            />
          </View>
        </Popup>
      ) : null}
      {panel === "undo" ? (
        <Popup onClose={() => setPanel(null)}>
          <ThemedText type="subtitle">還原上一筆？</ThemedText>
          <ThemedText>分數、彩池及牌局進度會回到上一筆記錄之前。</ThemedText>
          <View style={styles.decision}>
            <Action
              label="確定還原"
              primary
              onPress={confirmUndo}
              disabled={playerLocked || !session?.ledger.length}
              style={styles.half}
            />
            <Action
              label="取消"
              onPress={() => setPanel(null)}
              style={styles.half}
            />
          </View>
        </Popup>
      ) : null}
      {session && reservesOpen ? (
        <Popup onClose={() => setReservesOpen(false)}>
          <ThemedText type="subtitle">未入座玩家</ThemedText>
          {reserves.length > 0 ? (
            reserves.map((player) => {
              const sign = Score.fromString(player.balance).compare(
                Score.fromString("0"),
              );
              const stayStatus = stayLabel(
                leftNames.has(player.accountId ?? ""),
              );
              return (
                <View
                  key={player.id}
                  accessible
                  accessibilityLabel={`${player.name}，未入座，${stayStatus}，累積分數 ${formatBalance(player.balance)}`}
                  style={styles.reserveCard}
                >
                  <View style={{ flex: 1, gap: 6 }}>
                    <ThemedText style={{ fontWeight: "700" }}>
                      {player.name}
                    </ThemedText>
                    <ThemedText type="small" style={styles.reserveBadge}>
                      {`未入座 · ${stayStatus}`}
                    </ThemedText>
                  </View>
                  <View style={styles.reserveBalance}>
                    <ThemedText type="small" themeColor="textSecondary">
                      累積分數
                    </ThemedText>
                    <ThemedText
                      style={{
                        fontWeight: "700",
                        fontVariant: ["tabular-nums"],
                        color:
                          sign < 0
                            ? palette.negative
                            : sign > 0
                              ? palette.positive
                              : palette.ink,
                      }}
                    >
                      {formatBalance(player.balance)}
                    </ThemedText>
                  </View>
                </View>
              );
            })
          ) : (
            <ThemedText type="small" themeColor="textSecondary">
              未有未入座玩家。
            </ThemedText>
          )}
          <Action label="關閉" onPress={() => setReservesOpen(false)} />
        </Popup>
      ) : null}
      {session && more ? (
        <Popup onClose={() => setMore(false)}>
          <ThemedText type="subtitle">牌桌工具</ThemedText>
          <View style={styles.row}>
            <Choice
              label="牌局設定"
              onPress={() => setPanel("rules")}
              selected={false}
            />
            <Choice
              label="調分"
              onPress={() => setPanel("adjust")}
              selected={false}
              disabled={playerLocked}
            />
            <Choice
              label="玩家"
              onPress={() => setPanel("roster")}
              selected={false}
              disabled={playerLocked}
            />
            <Choice
              label="還原分數"
              onPress={() => setPanel("undo")}
              selected={false}
              disabled={playerLocked}
            />
            {session.redo.length > 0 ? (
              <Choice
                label="重做"
                onPress={confirmRedo}
                selected={false}
                disabled={playerLocked}
              />
            ) : null}
            <Choice
              label="修改記錄"
              onPress={() => setPanel("revise")}
              selected={false}
              disabled={playerLocked}
            />
            <Choice
              label="牌局"
              onPress={() => {
                setLifeError(null);
                setSessionTitleText(session.title ?? "");
                setPanel("life");
              }}
              selected={false}
              disabled={playerLocked}
            />
            <Choice
              label="牌局紀錄"
              onPress={() => {
                setMore(false);
                router.push("/history" as Href);
              }}
              selected={false}
            />
            <Choice label="擲骰" onPress={openDice} selected={false} />
            <Choice
              label="牌局室設定"
              onPress={() => {
                setMore(false);
                router.push("/room-settings" as Href);
              }}
              selected={false}
            />
            <Choice
              label="返回牌局室"
              onPress={() => {
                setMore(false);
                router.replace("/");
              }}
              selected={false}
            />
          </View>
          <Action label="關閉" onPress={() => setMore(false)} />
        </Popup>
      ) : null}
      {session &&
      !isWideLandscape &&
      showTable &&
      session.status === "playing" ? (
        <View
          style={[
            styles.handActions,
            { paddingBottom: 84 + Math.max(10, insets.bottom) },
          ]}
        >
          <Action
            label="食糊記分"
            primary
            icon={Plus}
            disabled={playerLocked}
            onPress={openWin}
            style={styles.handActionWide}
          />
          <Action
            label="流局"
            disabled={playerLocked}
            onPress={() => setPanel("draw")}
            style={styles.handAction}
          />
          <Action
            label="還原"
            icon={Undo2}
            disabled={playerLocked || !session.ledger.length}
            onPress={() => setPanel("undo")}
            style={styles.handAction}
          />
        </View>
      ) : null}
      {!isWideLandscape ? (
        <SessionFloatingTabs
          panel={panel}
          showTable={showTable}
          minimized={barMinimized && !showTable}
          bottomInset={Math.max(10, insets.bottom)}
          onSelect={setPanel}
          onExpand={() => {
            if (!reduceMotion) {
              LayoutAnimation.configureNext(
                LayoutAnimation.Presets.easeInEaseOut,
              );
            }
            setBarMinimized(false);
          }}
        />
      ) : null}
    </ThemedView>
  );
}

function isShownDice(value: unknown): value is DiceRoll {
  if (typeof value !== "object" || value === null) return false;
  const roll = value as DiceRoll;
  return (
    Array.isArray(roll.faces) &&
    typeof roll.total === "number" &&
    typeof roll.seat === "string"
  );
}

function readFan(text: string): number | null {
  const trimmed = text.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const fan = Number(trimmed);
  return Number.isSafeInteger(fan) ? fan : null;
}

const SESSION_TABS = [
  { key: null, label: "牌桌", icon: Grid2X2 },
  { key: "ledger", label: "記錄", icon: History },
  { key: "settle", label: "找數", icon: Wallet },
  { key: "stats", label: "統計", icon: ChartNoAxesColumn },
] as const;

function SessionFloatingTabs({
  panel,
  showTable,
  minimized,
  bottomInset,
  onSelect,
  onExpand,
}: {
  panel: Panel;
  showTable: boolean;
  minimized: boolean;
  bottomInset: number;
  onSelect: (next: Panel) => void;
  onExpand: () => void;
}) {
  const activeTab =
    SESSION_TABS.find((tab) =>
      showTable ? tab.key === null : tab.key === panel,
    ) ?? SESSION_TABS[0];

  return (
    <View
      pointerEvents="box-none"
      style={[styles.floatingTabWrap, { bottom: bottomInset }]}
    >
      {minimized ? (
        <GlassSurface isInteractive style={styles.minimizedTabPill}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`展開分頁列，現為${activeTab.label}`}
            onPress={onExpand}
            style={({ pressed }) => [
              styles.minimizedTabButton,
              pressed && { opacity: 0.75 },
            ]}
          >
            <activeTab.icon size={20} color={palette.primary} aria-hidden />
            <ThemedText style={styles.minimizedTabText}>
              {activeTab.label}
            </ThemedText>
          </Pressable>
        </GlassSurface>
      ) : (
        <GlassSurface style={styles.floatingTabBar}>
          {SESSION_TABS.map((tab) => {
            const selected = showTable ? tab.key === null : panel === tab.key;
            return (
              <Pressable
                key={tab.label}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                onPress={() => onSelect(tab.key)}
                style={({ pressed }) => [
                  styles.floatingTab,
                  (selected || pressed) && {
                    backgroundColor: palette.selected,
                  },
                ]}
              >
                <tab.icon
                  size={20}
                  color={selected ? palette.primary : palette.muted}
                  aria-hidden
                />
                <ThemedText
                  numberOfLines={1}
                  style={{
                    fontSize: 12,
                    lineHeight: 16,
                    fontWeight: selected ? "700" : "600",
                    color: selected ? palette.primary : palette.muted,
                  }}
                >
                  {tab.label}
                </ThemedText>
              </Pressable>
            );
          })}
        </GlassSurface>
      )}
    </View>
  );
}

function Popup({
  onClose,
  children,
}: {
  onClose: () => void;
  children: ReactNode;
}) {
  const {
    width: windowWidth,
    height: windowHeight,
    isWideLandscape,
  } = useIPadLayout();
  const maxWidth = isWideLandscape
    ? Math.min(640, Math.round(windowWidth * 0.72))
    : Math.min(600, Math.round(windowWidth * 0.92));
  const maxHeight = Math.round(windowHeight * (isWideLandscape ? 0.88 : 0.85));
  const [contentHeight, setContentHeight] = useState(0);
  const contentHeightRef = useRef(0);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gesture) =>
          gesture.dy > 6 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dy > 60 || gesture.vy > 0.6) {
            onClose();
          }
        },
      }),
    [onClose],
  );
  const overflows = contentHeight > maxHeight;
  const height =
    contentHeight > 0 ? Math.min(contentHeight, maxHeight) : undefined;
  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <View style={styles.popupOverlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="關閉"
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <ScrollView
          ref={scroll}
          accessibilityViewIsModal
          keyboardShouldPersistTaps="handled"
          bounces={false}
          scrollEnabled={overflows}
          style={[
            styles.popupCard,
            { width: maxWidth, maxWidth, maxHeight, flexGrow: 0, height },
          ]}
        >
          <View
            style={styles.popupBody}
            onLayout={(event) => {
              const next = Math.ceil(event.nativeEvent.layout.height);
              if (next < contentHeightRef.current)
                scroll.current?.scrollTo({ y: 0, animated: false });
              contentHeightRef.current = next;
              setContentHeight((current) => (current === next ? current : next));
            }}
          >
            <View {...panResponder.panHandlers} style={styles.popupGrabberZone}>
              <View style={styles.popupGrabber} />
            </View>
            {children}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

function Choice({
  label,
  selected,
  disabled = false,
  onPress,
  style,
}: {
  label: string;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Action
      label={label}
      selected={selected}
      disabled={disabled}
      onPress={onPress}
      primary={label === "確定" || label === "確認記分" || label === "食糊!"}
      style={style}
    />
  );
}

const styles = StyleSheet.create({
  popupOverlay: {
    flex: 1,
    justifyContent: "center",
    backgroundColor: "rgba(0, 0, 0, 0.4)",
  },
  popupCard: {
    alignSelf: "center",
    flexGrow: 0,
    backgroundColor: palette.background,
    borderRadius: 30,
    borderCurve: "continuous",
    boxShadow: "0 20px 50px rgba(0, 0, 0, 0.22)",
    overflow: "hidden",
  },
  popupBody: { paddingHorizontal: 20, paddingBottom: 24, paddingTop: 12, gap: 16 },
  popupGrabberZone: {
    alignItems: "center",
    paddingVertical: 6,
    marginBottom: -8,
  },
  popupGrabber: {
    width: 36,
    height: 5,
    borderRadius: 999,
    backgroundColor: "#C7C7CC",
  },
  topGlassGroup: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 999,
    paddingHorizontal: 4,
  },
  topGlassItem: {
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 999,
  },
  topGlassDivider: {
    width: StyleSheet.hairlineWidth,
    height: 20,
    backgroundColor: palette.line,
  },
  topGlassText: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
    color: palette.ink,
  },
  screen: { flex: 1 },
  tableScroll: { flex: 1 },
  tableContent: {
    flexGrow: 1,
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
    paddingTop: 4,
    paddingBottom: 8,
    paddingHorizontal: 16,
    gap: 8,
  },
  tableShortcuts: { flexDirection: "row", alignItems: "stretch", gap: 8 },
  tableShortcut: { flex: 1 },
  content: {
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
    padding: 20,
    gap: 16,
    paddingBottom: 32,
  },
  contentLandscape: {
    maxWidth: 1080,
    paddingHorizontal: 24,
  },
  ipadTopBar: {
    width: "100%",
    maxWidth: 1120,
    alignSelf: "center",
    paddingHorizontal: 24,
    paddingTop: 4,
    paddingBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
  },
  ipadTopLeft: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  ipadTopTabs: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 999,
    padding: 4,
    gap: 4,
  },
  ipadTopTabItem: {
    minHeight: 40,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 999,
  },
  ipadTopRight: {
    flex: 1,
    alignItems: "flex-end",
  },
  ipadStageWrap: {
    flex: 1,
    width: "100%",
    maxWidth: 1120,
    alignSelf: "center",
    paddingHorizontal: 24,
  },
  ipadStageRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "stretch",
    gap: 20,
  },
  ipadCompassStage: {
    flex: 1.45,
    backgroundColor: "rgba(255, 255, 255, 0.55)",
    borderRadius: 28,
    borderCurve: "continuous",
    padding: 20,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  ipadRightRail: {
    justifyContent: "center",
    gap: 14,
  },
  ipadRailCard: {
    backgroundColor: palette.surface,
    borderRadius: 24,
    borderCurve: "continuous",
    boxShadow: "0 2px 12px rgba(0, 0, 0, 0.04)",
    padding: 16,
    gap: 12,
  },
  ipadCardHeading: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
    color: palette.muted,
  },
  ipadControlGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  ipadGridButton: {
    width: "48%",
    flexGrow: 1,
  },
  ipadRulePill: {
    backgroundColor: palette.selected,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  ledgerToolbarLandscape: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
  },
  ledgerControlsLandscape: {
    flex: 1,
    maxWidth: 460,
  },
  ledgerIntro: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  row: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.two },
  decision: { flexDirection: "row", alignItems: "stretch", gap: 12 },
  half: { flex: 1 },
  handActions: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 12,
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  handActionWide: { flex: 2, minHeight: 56 },
  handAction: { flex: 1, minHeight: 56, paddingHorizontal: 8 },
  panel: {
    gap: 14,
    padding: 18,
    borderRadius: 22,
    borderCurve: "continuous",
    backgroundColor: palette.surface,
    boxShadow: "0 1px 4px rgba(0, 0, 0, 0.04)",
  },
  emptyReserve: {
    padding: 12,
    borderRadius: 14,
    borderCurve: "continuous",
    backgroundColor: palette.grouped,
  },
  addReserve: {
    gap: 12,
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: palette.line,
  },
  heading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  compass: {
    width: "100%",
    alignSelf: "center",
    gap: 12,
  },
  compassEnd: { alignItems: "center" },
  compassSouth: { alignItems: "center", position: "relative" },
  reserveSlot: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    width: "28%",
    alignItems: "center",
    justifyContent: "center",
  },
  reserveButton: { width: "100%", minHeight: 48, paddingHorizontal: 8 },
  // A mahjong tile is longer than it is wide, about 26:19. All four seats stand tall.
  compassMiddle: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  tableCenter: {
    flex: 1,
    marginHorizontal: 8,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  centerWind: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: "700",
    color: palette.ink,
    textAlign: "center",
  },
  centerChoice: {
    minHeight: 32,
    paddingVertical: 2,
    paddingHorizontal: 8,
  },
  centerWindsGlass: {
    flexDirection: "row",
    gap: 2,
    padding: 3,
    borderRadius: 999,
  },
  centerWindChip: {
    minWidth: 26,
    alignItems: "center",
    paddingVertical: 2,
    paddingHorizontal: 5,
    borderRadius: 999,
  },
  progressSwitchTrack: {
    flexDirection: "row",
    borderRadius: 999,
    padding: 2,
    gap: 2,
  },
  progressSwitchFallback: {
    backgroundColor: palette.fill,
  },
  progressSwitchChip: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  progressSwitchChipActive: {
    backgroundColor: palette.surface,
    boxShadow: "0 1px 3px rgba(0, 0, 0, 0.12)",
  },
  compassCard: {
    width: "100%",
    height: "100%",
    flexGrow: 0,
    padding: 8,
    gap: 2,
    borderRadius: 22,
    borderCurve: "continuous",
    boxShadow: "0 4px 16px rgba(0, 0, 0, 0.06)",
    alignItems: "center",
    justifyContent: "center",
  },
  compassVacant: {
    backgroundColor: palette.grouped,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: palette.tertiary,
    boxShadow: "none",
  },
  compassDealer: {
    borderWidth: 2,
    borderColor: palette.orange,
    boxShadow: "0 6px 20px rgba(255, 149, 0, 0.16)",
  },
  compassCenter: { textAlign: "center", alignSelf: "stretch" },
  compassBadge: { position: "absolute", top: 6, right: 6 },
  compassName: { fontSize: 16, lineHeight: 22, fontWeight: "700" },
  compassScore: { fontSize: 28, lineHeight: 32 },
  reserveCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    padding: 16,
    borderRadius: 18,
    borderCurve: "continuous",
    backgroundColor: palette.surface,
    boxShadow: "0 1px 4px rgba(0, 0, 0, 0.04)",
  },
  reserveBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    overflow: "hidden",
    backgroundColor: palette.fill,
    color: palette.muted,
  },
  reserveBalance: {
    gap: 4,
    alignItems: "flex-end",
    maxWidth: "50%",
    flexShrink: 1,
  },
  scoreCard: {
    width: "47%",
    flexGrow: 1,
    borderRadius: 22,
    borderCurve: "continuous",
    padding: 10,
    gap: 4,
    backgroundColor: palette.surface,
    boxShadow: "0 4px 16px rgba(0, 0, 0, 0.06)",
  },
  noticeBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginHorizontal: 16,
    marginTop: 4,
    paddingVertical: 12,
    paddingLeft: 16,
    paddingRight: 12,
    borderRadius: 999,
  },
  noticeText: { flex: 1, color: palette.positive, fontWeight: "600" },
  preview: {
    padding: 16,
    borderRadius: 16,
    borderCurve: "continuous",
    backgroundColor: palette.selected,
    gap: 8,
  },
  score: {
    fontSize: 36,
    lineHeight: 44,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  badge: {
    backgroundColor: palette.orangeTint,
    color: palette.orangeText,
    fontWeight: "700",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    overflow: "hidden",
  },
  floatingTabWrap: {
    position: "absolute",
    left: 16,
    right: 16,
    alignItems: "center",
  },
  floatingTabBar: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    maxWidth: 460,
    borderRadius: 999,
    padding: 4,
    gap: 4,
  },
  floatingTab: {
    flex: 1,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    borderRadius: 999,
  },
  minimizedTabPill: {
    borderRadius: 999,
  },
  minimizedTabButton: {
    minHeight: 48,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 999,
  },
  minimizedTabText: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "700",
    color: palette.primary,
  },
  input: {
    minHeight: 48,
    borderRadius: 12,
    borderCurve: "continuous",
    backgroundColor: palette.grouped,
    paddingHorizontal: 14,
    fontSize: 17,
  },
});

export default withRoom(SessionScreen);
