import colors from "@/assets/colors";
import { Stack } from "expo-router";

export default function RootLayout() {
  return <Stack 
    screenOptions={{
      headerShown: false,
      // headerTitle: "", 
      // headerStyle: {
      //   backgroundColor: colors.linen, 
      // },
    }}
  />;
}
