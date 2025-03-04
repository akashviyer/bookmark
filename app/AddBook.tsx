import React, { useState, useCallback } from "react";
import { View, TextInput, StyleSheet, FlatList, Text, Image, ActivityIndicator, TouchableOpacity } from "react-native";
import { Feather } from "@expo/vector-icons";
import colors from "@/assets/colors";
import { useRouter } from "expo-router";
import debounce from "lodash.debounce";
import validGenres from "./constants/genres";

type Book = {
  key: string;
  cover_i?: number;
  title: string;
  author_name?: string[];
  first_publish_year?: number;
  publisher?: string[];
  subject?: string[];
  isbn?: string;
};

const AddBook: React.FC = () => {
  const router = useRouter(); // For navigation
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
        `https://openlibrary.org/search.json?q=${encodeURIComponent(searchQuery)}&limit=20&fields=key,title,author_name,first_publish_year,cover_i,subject,isbn`
      );
      const data = await response.json();
  
      // Using a Set to track seen books to avoid duplicates
      const seenBooks = new Set();
      const filteredBooks = data.docs
        .map((book: Book) => {
          const titleLower = book.title.toLowerCase();
          const isBoxSet = /(box set)/i.test(titleLower);
          const author = book.author_name ? book.author_name.join(", ").toLowerCase() : "unknown";
          const isStudyGuide =
            /(study guide|quicklet|student workbook|supersummary|cliffsnotes|review)/i.test(titleLower) ||
            /(supersummary|sparknotes|cliffsnotes)/i.test(author);
  
          const bookKey = `${titleLower}-${author}`;
  
          if (book.cover_i && !isBoxSet && !isStudyGuide && !seenBooks.has(bookKey)) {
            seenBooks.add(bookKey);
  
            const formattedSubjects =
              book.subject?.map((subject) =>
                subject
                  .toLowerCase()
                  .replace(/\b\w/g, (char) => char.toUpperCase())
              ) || [];
  
            const genres = formattedSubjects.filter((subject) => validGenres.has(subject));
  
            return {
              ...book,
              subject: genres.length > 0 ? genres : ["N/A"],
              isbn: book.isbn?.[0] || null, // Get the first available ISBN
            };
          }
          return null;
        })
        .filter(Boolean);
  
      setBooks(filteredBooks);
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

  const handleBookPress = (book: Book) => {
    router.push({
      pathname: "/books/[id]",
      params: {
        id: book.key,
        title: book.title,
        author: book.author_name?.join(", ") || "Unknown",
        year: book.first_publish_year || "N/A",
        publisher: book.publisher?.join(", ") || "N/A",
        cover: book.cover_i ? `https://covers.openlibrary.org/b/id/${book.cover_i}-L.jpg` : null,
        subject: book.subject?.join(", ") || "N/A",
        isbn: book.isbn || null,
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
        ItemSeparatorComponent={renderSeparator}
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
    backgroundColor: colors.offwhite,
    alignItems: "center",
    justifyContent: "flex-start",
    paddingTop: 80,
    width: "100%",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.offwhite,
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
  textContainer: {
    flex: 1, // Take up remaining space
    justifyContent: 'center', // Center text vertically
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