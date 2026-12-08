import { AppFrame } from "@/components/app-frame";
import { EntryGate } from "@/entry/gate";
import { MutationCover } from "@/entry/mutation-cover";
import { StartupCover } from "@/components/loading-screen";
import { View } from "react-native";
import { DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";

import { ui } from "@/locale";
import { LocalStoreRoot } from "@/storage/local-store-root";

SplashScreen.preventAutoHideAsync();

const appleTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: "#007AFF",
    background: "#F2F2F7",
    card: "#FFFFFF",
    text: "#000000",
    border: "rgba(60, 60, 67, 0.14)",
  },
};

export default function RootLayout() {
  return (
    <ThemeProvider value={appleTheme}>
      <StatusBar style="dark" />
      <View style={{ flex: 1 }}>
        <LocalStoreRoot>
          <AppFrame>
            <EntryGate>
              <Stack
                screenOptions={{
                  headerShown: false,
                  title: ui.appName,
                  gestureEnabled: true,
                  fullScreenGestureEnabled: true,
                }}
              />
            </EntryGate>
          </AppFrame>
          <StartupCover />
          <MutationCover />
        </LocalStoreRoot>
      </View>
    </ThemeProvider>
  );
}
