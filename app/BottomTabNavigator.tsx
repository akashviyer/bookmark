import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Image, Dimensions, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';

import AddBook from './AddBook';
import Profile from './Profile';
import colors from '@/assets/colors';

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
                source={require('../assets/icons/bookshelf.png')}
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
                source={require('../assets/icons/add-book.png')}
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
                source={require('../assets/icons/profile.png')}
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
    </>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#fcfaf2',
    height: 80,
  },
  indicator: {
    position: 'absolute',
    bottom: 80, // position above the tab bar
    height: 4,
    backgroundColor: colors.sand,
    borderRadius: 2,
  },
});
