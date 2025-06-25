import React, { useState, useCallback } from "react";
import { View, StyleSheet, FlatList, Text, Image, ActivityIndicator, TouchableOpacity } from "react-native";
import colors from "../assets/colors";
import { useRouter } from "expo-router";
import debounce from "lodash.debounce";
import SearchBar from "../components/SearchBar";
import { fetchBooks } from "../utils/FetchBooks";
import { Book } from "../assets/types";

const AddBook: React.FC = () => {
  const router = useRouter(); // For navigation
  const [query, setQuery] = useState<string>("");
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const debouncedFetchBooks = useCallback(debounce(async (text) => {
    const results = await fetchBooks(text);
    setBooks(results);
    setLoading(false);
  }, 800), []);

  const handleSearch = (text: string) => {
    setQuery(text);
    setLoading(true);
    debouncedFetchBooks(text);
  };

  const handleClearSearch = () => {
    setQuery("");
    setBooks([]);
  };

  const handleBookPress = (book: Book) => {
    router.push({
      pathname: "/books/[id]",
      params: {
        id: book.key,
        isbn: book.isbn?.[0] || "",
        title: book.title,
        author: book.author_name?.join(", ") || "Unknown",
        year: book.first_publish_year || "",
        publisher: book.publisher?.join(", ") || "",
        cover: book.cover_i ? `https://covers.openlibrary.org/b/id/${book.cover_i}-L.jpg` : null,
        subject: book.subject?.join(", ") || "",
      },
    });
  };

  const renderSeparator = () => (
    <View
      style={{
        backgroundColor: '#ddd',
        height: 0.5,
        marginHorizontal: 20
      }}
    />
  );

  return (
    <View style={styles.container}>
      <SearchBar query={query} onSearch={handleSearch} onClear={handleClearSearch} />

      {loading && <ActivityIndicator size="large" color={colors.camel} style={styles.loader} />}

      <FlatList
        data={books}
        keyExtractor={(item) => item.key}
        ItemSeparatorComponent={renderSeparator}
        contentContainerStyle={{ paddingBottom: 80 }}
        renderItem={({ item }) => (
          <TouchableOpacity onPress={() => handleBookPress(item)}>
            <View style={styles.bookItem}>
              {item.cover_i ? (
                <Image source={{ uri: `https://covers.openlibrary.org/b/id/${item.cover_i}-M.jpg` }} style={styles.bookCover} />
              ) : (
                <View style={styles.noCover} />
              )}
              <View>
                <Text style={styles.bookTitle}>{item.title}</Text>
                {item.author_name && <Text style={styles.bookAuthor}>{item.author_name[0]}</Text>}
                <Text style={styles.bookGenre}>{item.subject?.slice(0, 3).join(", ") || "N/A"}</Text>
              </View>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-start",
    backgroundColor: colors.bm_white,
    paddingTop: 80,
    width: "100%",
  },
  loader: {
    marginTop: 20,
  },
  bookItem: {
    flexDirection: 'row',
    paddingVertical: 10,
    width: '75%',
    paddingHorizontal: 20,
  },
  bookCover: {
    width: 80,
    height: 120,
    borderRadius: 2,
    marginRight: 15,
  },
  noCover: {
    width: 80,
    height: 120,
    backgroundColor: "#ccc",
    marginRight: 15,
  },
  bookTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 4,
    flexWrap: "wrap", // Allow text to wrap
  },
  bookAuthor: {
    fontSize: 14,
    flexWrap: "wrap", // Allow text to wrap
    marginBottom: 10
  },
  bookGenre: {
    fontSize: 12,
    color: "gray",
    alignItems: 'flex-end'
  },
  separator: {
    height: 1,
    backgroundColor: '#ddd',
    marginVertical: 5,
  },
});

export default AddBook;