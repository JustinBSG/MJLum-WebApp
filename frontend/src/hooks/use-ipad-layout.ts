import { Platform, useWindowDimensions } from "react-native";

export function useIPadLayout() {
  const { width, height } = useWindowDimensions();
  const isPad =
    Platform.OS === "ios" && Boolean((Platform as { isPad?: boolean }).isPad);
  const isLandscape = width > height;
  const isWideLandscape = isLandscape && (isPad || width >= 900);
  const requiresRotate = isPad && !isLandscape;

  return {
    isPad,
    isLandscape,
    isWideLandscape,
    requiresRotate,
    width,
    height,
  };
}
