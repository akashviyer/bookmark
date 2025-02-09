import { useLocalSearchParams } from "expo-router";
import { View, Text, Image, StyleSheet, ScrollView, TouchableOpacity } from "react-native";
import { useState } from "react";
import { Bookmark, BookPlus } from "lucide-react-native";

export default function BookDetails() {
  const { title, author, year, publisher, cover, subject } = useLocalSearchParams();
  const [isBookmarked, setIsBookmarked] = useState(false);

  const coverUri = Array.isArray(cover) ? cover[0] : cover;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {cover ? <Image source={{ uri: coverUri }} style={styles.bookCover} /> : <View style={styles.noCover} />}
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.author}>{author}</Text>
        <Text>Published: {year}</Text>
        <Text>Publisher: {publisher}</Text>
        <Text>Genres: {subject}</Text>

        {/* Buttons Row */}
        <View style={styles.buttonsContainer}>
          {/* Add to Bookshelf Button */}
          <TouchableOpacity style={styles.button}>
            <BookPlus size={22} color="white" />
            <Text style={styles.buttonText}>Add to Bookshelf</Text>
          </TouchableOpacity>

          {/* To Be Read Button */}
          <TouchableOpacity
            style={[styles.button, isBookmarked ? styles.bookmarkedButton : {}]}
            onPress={() => setIsBookmarked(!isBookmarked)}
          >
            <Bookmark size={22} color="white" fill={isBookmarked ? "white" : "none"} />
            <Text style={styles.buttonText}>To Be Read</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f9f5eb" },
  scrollContent: { padding: 20, alignItems: "center" },
  bookCover: { width: 150, height: 220, marginBottom: 20 },
  noCover: { width: 150, height: 220, backgroundColor: "#ccc", marginBottom: 20 },
  title: { fontSize: 22, fontWeight: "bold", textAlign: "center", marginBottom: 10 },
  author: { fontSize: 18, fontStyle: "italic", textAlign: "center", marginBottom: 10 },

  // Buttons Row
  buttonsContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 20,
    gap: 15,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#c29b6d",
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 25,
    gap: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 4,
  },
  bookmarkedButton: {
    backgroundColor: "#8e5f3a",
  },
  buttonText: {
    fontSize: 16,
    color: "white",
    fontWeight: "bold",
  },
});
