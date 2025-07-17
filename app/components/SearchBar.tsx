import React, { useRef } from "react";
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Text,
} from "react-native";
import { Feather } from "@expo/vector-icons";

type SearchBarProps = {
  query: string;
  onSearch: (text: string) => void;
  onClear: () => void;
  onFocus?: () => void;
  showCancel?: boolean;
  onCancel?: () => void;
};

const SearchBar: React.FC<SearchBarProps> = ({
  query,
  onSearch,
  onClear,
  onFocus,
  showCancel = false,
  onCancel,
}) => {
  const inputRef = useRef<TextInput>(null);

  return (
    <View style={styles.wrapper}>
      <View style={styles.searchContainer}>
        <Feather name="search" size={20} color="gray" style={styles.icon} />
        <TextInput
          ref={inputRef}
          style={styles.input}
          placeholder="Search a book..."
          placeholderTextColor="gray"
          value={query}
          onChangeText={onSearch}
          onFocus={onFocus}
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={onClear}>
            <Feather name="x" size={18} color="gray" style={styles.icon} />
          </TouchableOpacity>
        )}
      </View>
      {showCancel && (
        <TouchableOpacity
          onPress={() => {
            inputRef.current?.blur();
            onCancel?.();
          }}
        >
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    width: "100%",
  },
  searchContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: 10,
    paddingHorizontal: 10,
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
  },
  cancelText: {
    color: "#4e1612",
    fontSize: 16,
    marginLeft: 10,
    marginBottom: 10,
  },
});

export default SearchBar;
