import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { NavigationContainer } from '@react-navigation/native'
import { Image } from "react-native";
import AddBook from "./AddBook"
import Profile from "./Profile";
// import ReadingList from "./ReadingList"
import colors from "@/assets/colors";

const ReadingListScreen = () => <AddBook />;
const AddBookScreen = () => <AddBook />;
const ProfileScreen = () => <Profile />;

const Tab = createBottomTabNavigator();

const BottomTabNavigator = () => {
  return (
    <NavigationContainer>
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: colors.sage, height: 80 },
        tabBarShowLabel: false,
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
    </NavigationContainer>
  );
};

export default BottomTabNavigator;