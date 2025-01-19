import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { NavigationContainer } from "@react-navigation/native";
import { Image, View, StyleSheet, Dimensions } from "react-native";
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from "react-native-reanimated";
import AddBook from "./AddBook";
import Profile from "./Profile";
// import ReadingList from "./ReadingList"
import colors from "@/assets/colors";

const ReadingListScreen = () => <AddBook />;
const AddBookScreen = () => <AddBook />;
const ProfileScreen = () => <Profile />;

const Tab = createBottomTabNavigator();
const { width } = Dimensions.get("window");

const BottomTabNavigator = () => {
  const tabCount = 3; // Number of tabs
  const barWidth = width / tabCount; // Width of each tab
  const translateX = useSharedValue(0); // Shared value for the sliding bar position

  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarStyle: styles.tabBar,
          tabBarShowLabel: false,
        }}
        screenListeners={{
          state: (e) => {
            const index = e.data.state.index;
            translateX.value = withSpring(index * barWidth, {
              damping: 8, // Controls how much the motion slows down
              stiffness: 150, // Controls how bouncy the effect is
              mass: 0.2, // Adjusts how "heavy" the movement feels
            });
          },
        }}
      >
        <Tab.Screen
          name="Bookshelf"
          component={ReadingListScreen}
          options={{
            tabBarIcon: ({ size }) => (
              <Image
                source={require("../assets/icons/bookshelf.png")}
                style={{ width: size, height: size }}
              />
            ),
          }}
        />
        <Tab.Screen
          name="AddBook"
          component={AddBookScreen}
          options={{
            tabBarIcon: ({ size }) => (
              <Image
                source={require("../assets/icons/add-book.png")}
                style={{ width: size, height: size }}
              />
            ),
          }}
        />
        <Tab.Screen
          name="Profile"
          component={ProfileScreen}
          options={{
            tabBarIcon: ({ size }) => (
              <Image
                source={require("../assets/icons/profile.png")}
                style={{ width: size, height: size }}
              />
            ),
          }}
        />
      </Tab.Navigator>

      {/* Sliding Indicator */}
      <Animated.View
        style={[
          styles.indicator,
          { width: barWidth },
          useAnimatedStyle(() => ({
            transform: [{ translateX: translateX.value }],
          })),
        ]}
      />
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: "#fcfaf2",
    height: 80,
  },
  indicator: {
    position: "absolute",
    bottom: 80, // Aligns the bar above the tab bar (adjust height as needed)
    height: 4,
    backgroundColor: colors.sand, // Color from your palette
    borderRadius: 2,
  },
});

export default BottomTabNavigator;
