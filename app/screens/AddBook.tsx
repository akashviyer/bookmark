import React, { useState, useCallback, useEffect } from "react";
import {
  View,
  StyleSheet,
  FlatList,
  Text,
  ActivityIndicator,
  TouchableOpacity,
  Dimensions
} from "react-native";
import { Image as ExpoImage} from "expo-image";
import colors from "../assets/colors";
import { useRouter } from "expo-router";
import debounce from "lodash.debounce";
import SearchBar from "../components/SearchBar";
import { fetchBooks } from "../utils/FetchBooks";
import { fetchUsers } from "../utils/fetchUsers";
import { Book } from "../assets/types";
import { supabase } from "../../supabase";
import { getStorageUrl } from "../utils/getStorageUrl";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from "react-native-reanimated";


const AddBook: React.FC = () => {
  const router = useRouter();
  const [query, setQuery] = useState<string>("");
  const [books, setBooks] = useState<Book[]>([]);
  const [userResults, setUserResults] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [showTabs, setShowTabs] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<"Books" | "Profiles">("Books");
  
  const screenWidth = Dimensions.get("window").width;
  const tabWidth = screenWidth / 2;
  const underlineTranslateX = useSharedValue(0);

  const debouncedFetchBooks = useCallback(
    debounce(async (text) => {
      const results = await fetchBooks(text);
      setBooks(results);
      setLoading(false);
    }, 800),
    []
  );

  const handleTabSwitch = (tab: "Books" | "Profiles") => {
    setActiveTab(tab);
  
    const index = tab === "Books" ? 0 : 1;
    underlineTranslateX.value = withTiming(index * tabWidth, { duration: 200 });

    if (query.trim() === "") return;
  
    setLoading(true);
  
    if (tab === "Books") {
      debouncedFetchBooks(query);
    } else {
      fetchUsers(query).then((results) => {
        setUserResults(results);
        setLoading(false);
      });
    }
  };
  
  const debouncedTabSwitch = useCallback(
    debounce(handleTabSwitch, 180),
    [query]
  );
  

  const handleSearch = (text: string) => {
    setQuery(text);

    if (text.trim() === "") {
      setBooks([]);
      setUserResults([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    if (activeTab === "Books") {
      debouncedFetchBooks(text);
    } else {
      fetchUsers(text).then((results) => {
        setUserResults(results);
        setLoading(false);
      });
    }
  };

  const handleClearSearch = () => {
    setQuery("");
    setBooks([]);
    setUserResults([]);
  };

  const handleCancelSearch = () => {
    setQuery("");
    setBooks([]);
    setUserResults([]);
    setShowTabs(false);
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
        cover: book.cover_i
          ? `https://covers.openlibrary.org/b/id/${book.cover_i}-L.jpg`
          : null,
        subject: book.subject?.join(", ") || "",
      },
    });
  };

    const underlineStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: underlineTranslateX.value }],
  }));

  useEffect(() => {
    // Set underline to correct position on first tab open
    if (showTabs) {
      const index = activeTab === "Books" ? 0 : 1;
      underlineTranslateX.value = index * tabWidth;
    }
  }, [showTabs]);

  return (
    <View style={styles.container}>
      <SearchBar
        query={query}
        onSearch={handleSearch}
        onClear={handleClearSearch}
        onFocus={() => setShowTabs(true)}
        showCancel={showTabs}
        onCancel={handleCancelSearch}
      />

      {showTabs && (
        <>
          <View style={styles.tabRow}>
            {["Books", "Profiles"].map((tab) => (
              <TouchableOpacity
                key={tab}
                style={styles.tabButton}
                onPress={() => debouncedTabSwitch(tab as "Books" | "Profiles")}
              >
                <Text
                  style={[
                    styles.tabText,
                    activeTab === tab && styles.activeTabText,
                  ]}
                >
                  {tab}
                </Text>
              </TouchableOpacity>
            ))}
            <Animated.View style={[styles.underline, underlineStyle]} />
          </View>

          {activeTab === "Books" ? (
            loading ? (
              <ActivityIndicator
                size="large"
                color={colors.camel}
                style={{ marginTop: 20 }}
              />
            ) : (
              <FlatList
                data={books}
                keyExtractor={(item) => item.key}
                contentContainerStyle={{ paddingBottom: 80 }}
                renderItem={({ item }) => (
                  <TouchableOpacity onPress={() => handleBookPress(item)}>
                    <View style={styles.bookItem}>
                      {item.cover_i ? (
                        <ExpoImage
                          source={{
                            uri: `https://covers.openlibrary.org/b/id/${item.cover_i}-M.jpg`,
                          }}
                          style={styles.bookCover}
                          contentFit="cover"
                          cachePolicy="memory-disk"
                        />
                      ) : (
                        <View style={styles.noCover} />
                      )}
                      <View>
                        <Text style={styles.bookTitle}>{item.title}</Text>
                        {item.author_name && (
                          <Text style={styles.bookAuthor}>
                            {item.author_name[0]}
                          </Text>
                        )}
                        <Text style={styles.bookGenre}>
                          {item.subject?.slice(0, 3).join(", ") || "N/A"}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                )}
              />
            )
          ) : loading ? (
            <ActivityIndicator
              size="large"
              color={colors.camel}
              style={{ marginTop: 20 }}
            />
          ) : (
            <FlatList
              data={userResults}
              keyExtractor={(item) => item.objectID}
              contentContainerStyle={{ paddingBottom: 80 }}
              renderItem={({ item }) => {
                const avatarUrl = getStorageUrl("avatars", item.profile_pic);
                
                return (
                  <TouchableOpacity
                    onPress={() =>
                      router.push({
                        pathname: "/users/[username]",
                        params: {
                          display_name: item.display_name,
                          username: item.username,
                          avatar_url: avatarUrl, 
                          user_id: item.objectID,
                        },
                      })
                    }
                  >
                  <View style={styles.userItem}>
                    <ExpoImage
                      source={
                        avatarUrl
                          ? { uri: avatarUrl }
                          : require("../assets/placeholders/bookmark_pfp.jpg")
                      }
                      style={styles.avatar}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                    />
                    <View style={styles.userTextContainer}>
                      <Text style={styles.displayName}>{item.display_name}</Text>
                      <Text style={styles.username}>@{item.username}</Text>
                    </View>
                  </View>
                  </TouchableOpacity>
                );
              }}              
            />
          )}
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "stretch",
    justifyContent: "flex-start",
    backgroundColor: colors.bm_white,
    paddingTop: 80,
    width: "100%",
  },
  tabRow: {
    flexDirection: "row",
    justifyContent: "center",
    width: "100%",
    marginBottom: 10,
  },
  tabButton: {
    paddingVertical: 8,
    paddingHorizontal: 73,
    borderBottomWidth: 2,
    borderColor: "transparent",
  },
  activeTab: {
    borderColor: colors.camel,
  },
  tabText: {
    fontSize: 16,
    color: "#777",
  },
  activeTabText: {
    color: colors.camel,
    fontWeight: "bold",
  },
  underline: {
    position: "absolute",
    bottom: 0,
    left: '0%',
    width: '50%',
    height: 2,
    backgroundColor: colors.camel,
  },
  bookItem: {
    flexDirection: "row",
    paddingVertical: 10,
    width: "100%",
    paddingHorizontal: 20,
    alignItems: "flex-start",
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
    flexWrap: "wrap",
  },
  bookAuthor: {
    fontSize: 14,
    flexWrap: "wrap",
    marginBottom: 10,
  },
  bookGenre: {
    fontSize: 12,
    color: "gray",
    alignItems: "flex-end",
  },
  userItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    width: "100%",
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 12,
    backgroundColor: "#ccc",
  },
  userTextContainer: {
    flexDirection: "column",
    alignItems: "flex-start",
  },
  displayName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#000",
  },
  username: {
    fontSize: 14,
    color: "gray",
    marginTop: 2,
  },  
});

export default AddBook;