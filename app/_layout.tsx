import colors from "@/assets/colors";
import { Stack } from "expo-router";

export default function RootLayout() {
  return <Stack 
    screenOptions={{
      headerShown: true,
      headerShadowVisible: false,
      headerTitle: "", 
      headerStyle: {
        backgroundColor: colors.offwhite
      },
    }}
  />;
}
