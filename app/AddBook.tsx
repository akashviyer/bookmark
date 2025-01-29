import React, { useState, useCallback } from "react";
import { View, TextInput, StyleSheet, FlatList, Text, Image, ActivityIndicator } from "react-native";
import { Feather } from "@expo/vector-icons";
import colors from "@/assets/colors";
import debounce from "lodash.debounce";

type Book = {
  key: string;
  cover_i?: number;
  title: string;
  author_name?: string[];
  first_publish_year?: number;
  publisher?: string[];
  subject?: string[];
};

const AddBook: React.FC = () => {
  const [query, setQuery] = useState<string>("");
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const fetchBooks = async (searchQuery: string) => {
    if (!searchQuery) {
      setBooks([]);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(
        `https://openlibrary.org/search.json?q=${encodeURIComponent(searchQuery)}&limit=20&fields=key,title,author_name,first_publish_year,cover_i,subject`
      );
      const data = await response.json();
      setBooks(data.docs || []);
    } catch (error) {
      console.error("Error fetching books:", error);
    }
    setLoading(false);
  };

  const debouncedFetchBooks = useCallback(debounce(fetchBooks, 800), []);

  const handleSearch = (text: string) => {
    setQuery(text);
    debouncedFetchBooks(text);
  };

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <Feather name="search" size={20} color="gray" style={styles.icon} />
        <TextInput
          style={styles.input}
          placeholder="Search a book..."
          placeholderTextColor="gray"
          value={query}
          onChangeText={handleSearch}
        />
      </View>
      
      {loading && <ActivityIndicator size="large" color={colors.camel} style={styles.loader} />}
      
      <FlatList
        data={books}
        keyExtractor={(item) => item.key}
        renderItem={({ item }) => (
          <View style={styles.bookItem}>
            <View style={styles.bookContent}>
              {item.cover_i ? (
                <Image
                  source={{ uri: `https://covers.openlibrary.org/b/id/${item.cover_i}-M.jpg` }}
                  style={styles.bookCover}
                />
              ) : (
                <View style={styles.noCover} />
              )}
              <View style={styles.bookDetails}>
                <Text style={styles.bookTitle}>{item.title}</Text>
                {item.author_name && (
                  <Text style={styles.bookAuthor}>
                    {item.author_name.join(", ")}
                  </Text>
                )}
              </View>
            </View>
            <Text style={styles.bookMeta}>
              Published: {item.first_publish_year || "N/A"}
            </Text>
            <Text style={styles.bookGenre}>
              Genre: {item.subject?.slice(0, 3).join(", ") || "N/A"}
            </Text>
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.linen,
    alignItems: "center",
    justifyContent: "flex-start",
    paddingTop: 20,
    width: "100%",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: 10,
    paddingHorizontal: 10,
    width: "90%",
    height: 40,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    borderWidth: 1,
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
  loader: {
    marginTop: 20,
  },
  bookItem: {
    flex: 1,
    margin: 10,
    backgroundColor: "white",
    padding: 10,
    borderRadius: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    width: "90%", // Full width for each item, no grid layout
    marginBottom: 20,
  },
  bookContent: {
    alignItems: "center", // Center the content vertically and horizontally
    justifyContent: "center",
    marginBottom: 10,
  },
  bookCover: {
    width: 120,
    height: 180,
    marginBottom: 8,
  },
  noCover: {
    width: 120,
    height: 180,
    backgroundColor: "#ccc",
    marginBottom: 8,
  },
  bookDetails: {
    alignItems: "center", // Center the title and author below the cover
  },
  bookTitle: {
    fontSize: 16,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 4,
  },
  bookAuthor: {
    fontSize: 14,
    color: "gray",
    textAlign: "center",
  },
  bookMeta: {
    fontSize: 12,
    color: "gray",
    marginTop: 4,
    textAlign: "center",
  },
  bookGenre: {
    fontSize: 12,
    color: "gray",
    fontStyle: "italic",
    textAlign: "center",
  },
});

export default AddBook;
