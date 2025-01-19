import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Image } from "react-native";
import SearchScreen from "./SearchScreen";
import colors from "@/assets/colors";

const BookshelfScreen = () => <SearchScreen />;
const AddBookScreen = () => <SearchScreen />;
const ProfileScreen = () => <SearchScreen />;

const Tab = createBottomTabNavigator();

const BottomTabNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: colors.sage, height: 80 },
        tabBarShowLabel: false,
      }}
    >
      <Tab.Screen
        name="Bookshelf"
        component={BookshelfScreen}
        options={{
          tabBarIcon: ({ size }) => (
            <Image
              source={require("../assets/images/bookshelf.png")}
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
              source={require("../assets/images/add-book.png")}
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
              source={require("../assets/images/profile.png")}
              style={{ width: size, height: size }}
            />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

export default BottomTabNavigator;