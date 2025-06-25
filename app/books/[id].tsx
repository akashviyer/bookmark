import React, { useState, useEffect } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from "react-native";
import { Bookmark, BookPlus, ArrowLeft } from "lucide-react-native";
import { supabase } from "../../supabase";
import { formatAuthors } from "../utils/FormatAuthor";
import { useAuth } from "../AuthProvider";
import md5 from "md5";

export default function BookDetails() {
  const { title, author, year, publisher, cover, subject, isbn, id } = useLocalSearchParams();
  const [isBookAdded, setIsBookAdded] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { user } = useAuth();

  const addBookToBookshelf = async () => {
    if (isBookAdded) return;
  
    setLoading(true);
    console.log("Starting addBookToBookshelf...");
    
    try {
      let coverBucketFilepath = null;
  
      if (typeof cover === 'string' && cover.startsWith('http')) {
        const fileExt = cover.split(".").pop()?.split("?")[0] || "jpg";
        const hashedFilename = `${md5(cover)}.${fileExt}`;
        coverBucketFilepath = hashedFilename;
      }
  
      if (!coverBucketFilepath) {
        throw new Error("coverBucketFilepath is null! Check filename generation.");
      }
  
      console.log("Adding book to bookshelf with details:", {
        title,
        author,
        year,
        publisher,
        cover,
        coverBucketFilepath,
        subject,
        isbn,
        id
      });
      
      const { data, error } = await supabase.rpc("add_book", {
        book_title: title,
        book_author: author,
        book_year: year,
        book_publisher: publisher,
        book_cover_url: cover,
        book_cover_bucket_filepath: coverBucketFilepath,
        book_genres: typeof subject === 'string' ? subject.split(",").map((g) => g.trim()) : [],
        book_isbn: isbn ?? null,
      });
  
      if (error) {
        console.error("Supabase RPC Error:", error.message);
        throw new Error("Error adding book to bookshelf.");
      }
  
      // 👉 Call Edge Function to upload cover image
      const session = await supabase.auth.getSession();
      const accessToken = session.data.session?.access_token;
      const edgeResponse = await fetch(
        `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/save-book-cover`, 
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            record: {
              cover_url: cover,
              cover_bucket_filepath: coverBucketFilepath,
            },
          }),
      });
  
      if (!edgeResponse.ok) {
        const error = await edgeResponse.json();
        console.error("Edge Function Error:", error);
        throw new Error("Book added but cover upload failed.");
      }
  
      console.log("Cover image uploaded via Edge Function.");
      Alert.alert("Success", `Book added successfully!`);
      setIsBookAdded(true);
    } catch (error) {
      console.error("Error in addBookToBookshelf:", error);
      Alert.alert("Error", (error as Error).message);
    } finally {
      console.log("Finished addBookToBookshelf.");
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <ArrowLeft size={28} color="#4e1612" />
      </TouchableOpacity>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {typeof cover === "string" ? (
          <Image source={{ uri: cover }} style={styles.bookCover} />
        ) : (
          <View style={styles.noCover} />
        )}

        <Text style={styles.title}>{title}</Text>
        <Text style={styles.author}>{formatAuthors(author)}</Text>
        <Text style={styles.info}>Published: {year}</Text>
        <Text style={styles.info}>{subject}</Text>

        <View style={styles.buttonsContainer}>
          <TouchableOpacity
            style={styles.button}
            onPress={isBookAdded ? () => {} : addBookToBookshelf}
            disabled={isBookAdded || loading}
          >
            {loading ? (
              <ActivityIndicator color="#4e1612" />
            ) : (
              <BookPlus size={22} color="#4e1612" />
            )}
            <Text style={styles.buttonText}>
              {isBookAdded ? "Book Added" : "Add to Bookshelf"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, isBookmarked ? styles.bookmarkedButton : {}]}
            onPress={() => setIsBookmarked(!isBookmarked)}
          >
            {React.createElement(Bookmark, {
              size: 22,
              color: "#4e1612",
              fill: isBookmarked ? "#4e1612" : "none",
            })}
            <Text style={styles.buttonText}>
              {isBookmarked ? "Saved" : "Reading List"}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f9f5eb", paddingTop: 70 },
  scrollContent: { padding: 20, alignItems: "center", paddingTop: 50 },
  bookCover: { width: 165, height: 250, marginBottom: 20 },
  noCover: { width: 150, height: 220, backgroundColor: "#ccc", marginBottom: 20 },
  title: { fontSize: 22, fontWeight: "bold", textAlign: "center", marginBottom: 5 },
  author: { fontSize: 18, textAlign: "center", marginBottom: 10 },
  info: { fontSize: 13, textAlign: "center", color: "#333", marginBottom: 4 },
  buttonsContainer: { flexDirection: "row", justifyContent: "center", marginTop: 20, gap: 15 },
  button: { flexDirection: "row", alignItems: "center", paddingVertical: 12, paddingHorizontal: 5, gap: 8 },
  bookmarkedButton: { backgroundColor: "rgba(78, 22, 18, 0.4)" },
  buttonText: { fontSize: 16, color: "#4e1612", fontWeight: "bold" },
  backButton: { position: "absolute", top: 50, left: 20, zIndex: 10, padding: 10 },
});
