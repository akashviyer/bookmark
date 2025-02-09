import React from "react";
import { View, TextInput, TouchableOpacity, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";

type SearchBarProps = {
  query: string;
  onSearch: (text: string) => void;
  onClear: () => void;
};

const SearchBar: React.FC<SearchBarProps> = ({ query, onSearch, onClear }) => {
  return (
    <View style={styles.searchContainer}>
      <Feather name="search" size={20} color="gray" style={styles.icon} />
      <TextInput
        style={styles.input}
        placeholder="Search a book..."
        placeholderTextColor="gray"
        value={query}
        onChangeText={onSearch}
      />
      {query.length > 0 && (
        <TouchableOpacity onPress={onClear}>
          <Feather name="x" size={18} color="gray" style={styles.icon} />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
    searchContainer: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: 'white',
      borderRadius: 10,
      paddingHorizontal: 10,
      width: "90%",
      height: 40,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      borderWidth: 1,
      marginBottom: 10,
    },
    input: {
      flex: 1,
      height: 40,
      fontSize: 16,
      color: "black",
    },
    icon: {
      marginHorizontal: 8,
    }
  });

export default SearchBar;
