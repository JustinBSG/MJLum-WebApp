import { ScrollView, View, StyleSheet } from "react-native";
import { ThemedText } from "./themed-text";
import { palette } from "./table-ui";

export function DataTable({
  headers,
  rows,
  widths,
}: {
  headers: string[];
  rows: (string | number)[][];
  widths?: number[];
}) {
  const sizes = widths ?? headers.map(() => 120);
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator
      accessibilityLabel="資料表格"
    >
      <View style={s.table}>
        <View style={[s.row, s.head, rows.length > 0 && s.rowDivider]}>
          {headers.map((h, i) => (
            <ThemedText
              key={i}
              accessibilityRole="header"
              style={[s.cell, s.headCell, { width: sizes[i] }]}
            >
              {h}
            </ThemedText>
          ))}
        </View>
        {rows.length ? (
          rows.map((row, r) => (
            <View
              key={r}
              style={[
                s.row,
                r < rows.length - 1 && s.rowDivider,
              ]}
            >
              {row.map((v, c) => (
                <ThemedText
                  key={c}
                  style={[
                    s.cell,
                    { width: sizes[c], fontVariant: ["tabular-nums"] },
                  ]}
                >
                  {v}
                </ThemedText>
              ))}
            </View>
          ))
        ) : (
          <ThemedText themeColor="textSecondary" style={{ padding: 20 }}>
            未有記錄
          </ThemedText>
        )}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  table: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.line,
    borderRadius: 16,
    borderCurve: "continuous",
    backgroundColor: palette.surface,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    backgroundColor: palette.surface,
  },
  rowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: palette.line,
  },
  head: {
    backgroundColor: palette.grouped,
  },
  cell: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 48,
    fontSize: 16,
    lineHeight: 22,
    color: palette.ink,
  },
  headCell: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
    color: palette.muted,
    minHeight: 40,
    paddingVertical: 10,
  },
});
