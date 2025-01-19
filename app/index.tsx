import React from "react";
import { StatusBar } from "expo-status-bar";
import BottomTabNavigator from "./BottomTabNavigator";

export default function App() {
  return (
    <>
      <StatusBar style="dark" />
      <BottomTabNavigator />
    </>
  );
}