import colors from "../app/assets/colors";
import { Stack } from "expo-router";

export default function RootLayout() {
  return <Stack 
    screenOptions={{
      headerShown: false,
      contentStyle: {
        backgroundColor: colors.bm_white,
      },
      // headerTitle: "", 
      // headerStyle: {
      //   backgroundColor: colors.linen, 
      // },
    }}
  />;
}
