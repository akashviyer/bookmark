import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Image, Dimensions, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';

import AddBook from './screens/AddBook';
import Profile from './screens/Profile';
import colors from './assets/colors';

const ReadingListScreen = () => <AddBook />;
const AddBookScreen = () => <AddBook />;
const ProfileScreen = () => <Profile />;

const Tab = createBottomTabNavigator();
const { width } = Dimensions.get('window');

export default function BottomTabNavigator() {
  const tabCount = 3;
  const barWidth = width / tabCount;
  const translateX = useSharedValue(0);

  return (
    <>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarStyle: styles.tabBar,
          tabBarShowLabel: false,
          tabBarItemStyle: styles.tabBarItem, // This ensures vertical centering
        }}
        screenListeners={{
          state: (e) => {
            const index = e.data.state.index;
            translateX.value = withSpring(index * barWidth, {
              damping: 8,
              stiffness: 150,
              mass: 0.2,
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
                source={require("./assets/icons/bookshelf.png")}
                style={[styles.icon, { width: size, height: size }]}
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
                source={require("./assets/icons/add-book.png")}
                style={[styles.icon, { width: size, height: size } ]}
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
                source={require("./assets/icons/profile.png")}
                style={[styles.icon, { width: size, height: size }]}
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
    </>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.offwhite,
    height: 70, // Reduced height for better icon placement
    position: "absolute",
  },
  tabBarItem: {
    justifyContent: "center", // Ensures vertical centering
    alignItems: "center",
    height: "100%", // Takes full height of tab bar
    top: 13,
  },
  icon: {
    resizeMode: "contain", // Ensures proper scaling
  },
  indicator: {
    position: "absolute",
    bottom: 70, // Adjusted to match new tab bar height
    height: 4,
    backgroundColor: colors.sage,
    borderRadius: 2,
  },
});
