import { useLocalSearchParams } from "expo-router";
import { View, Text, Image, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from "react-native";
import { useState } from "react";
import { Bookmark, BookPlus } from "lucide-react-native";
import { supabase } from "@/lib/supabase";
import md5 from "md5";
import { useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";


export default function BookDetails() {
  const { title, author, year, publisher, cover, subject, isbn } = useLocalSearchParams();
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const addBookToBookshelf = async () => {
    setLoading(true);
    console.log("Starting addBookToBookshelf...");
  
    try {
      let coverBucketFilepath = null;
  
      if (typeof cover === 'string' && cover.startsWith('http')) {
        const fileExt = cover.split(".").pop();
        const hashedFilename = md5(cover);
        const fileName = `${hashedFilename}.${fileExt}`;
        coverBucketFilepath = `public/covers/${fileName}`;
      }
  
      if (!coverBucketFilepath) {
        throw new Error("coverBucketFilepath is null! Check filename generation.");
      }
  
      console.log("coverBucketFilepath generated:", coverBucketFilepath);
  
      // // Fetch the image safely
      // if (typeof cover !== 'string') {
      //   throw new Error("Cover URL is not a valid string.");
      // }
  
      // console.log("Fetching image from:", cover);
      // const response = await fetch(cover);
      // if (!response.ok) throw new Error("Failed to fetch cover image.");
      // const blob = await response.blob();
      // console.log("Image fetched successfully.");
  
      // // Check if file exists before uploading
      // console.log("Checking if file already exists...");
      // const { data: fileExists, error: checkError } = await supabase.storage
      //   .from("covers")
      //   .list('', { search: coverBucketFilepath });
  
      // if (checkError) {
      //   console.error("Error checking file existence:", checkError);
      //   throw new Error("Error checking file existence.");
      // }
  
      // console.log("File exists check result:", fileExists);
      
      // try {
      //   console.log("Uploading file:", coverBucketFilepath);
      
      //   const { data: uploadData, error: uploadError } = await supabase.storage
      //     .from("covers")
      //     .upload(coverBucketFilepath, blob, { contentType: blob.type || "image/jpeg" });
      
      //   console.log("Upload response:", { uploadData, uploadError });
      
      //   if (uploadError) {
      //     console.error("Upload error:", uploadError);
      //     throw new Error(`Upload failed: ${uploadError.message}`);
      //   }
      
      //   console.log("Upload successful:", uploadData);
      // } catch (uploadErr) {
      //   console.error("Unexpected upload error:", uploadErr);
      // }
      
      // Add book to the database
      console.log("Calling add_book RPC...");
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
  
      console.log("Book added successfully to database.");
      Alert.alert("Success", `Book added successfully to database!`);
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
      {/* Back Button */}
      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <ArrowLeft size={28} color="#4e1612" />
      </TouchableOpacity>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {typeof cover === "string" ? <Image source={{ uri: cover }} style={styles.bookCover} /> : <View style={styles.noCover} />}

        {/* Book Info */}
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.author}>by {author}</Text>
        <Text style={styles.info}>Published: {year}</Text>
        <Text style={styles.info}>{subject}</Text>

        {/* Action Buttons */}
        <View style={styles.buttonsContainer}>
          <TouchableOpacity style={styles.button} onPress={addBookToBookshelf} disabled={loading}>
            {loading ? (
              <ActivityIndicator color="#4e1612" />
            ) : (
              <BookPlus size={22} color="#4e1612" /> // Dark brown icon
            )}
            <Text style={styles.buttonText}>Add to Bookshelf</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.button, isBookmarked ? styles.bookmarkedButton : {}]}
            onPress={() => setIsBookmarked(!isBookmarked)}
          >
            <Bookmark size={22} color="#4e1612" fill={isBookmarked ? "#4e1612" : "none"} /> // Dark brown icon
            <Text style={styles.buttonText}>{isBookmarked ? "Saved" : "Reading List"}</Text>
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
  info: {
    fontSize: 13,
    textAlign: "center",
    color: "#333",
    marginBottom: 4,
  },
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
    paddingVertical: 12,
    paddingHorizontal: 5,
    gap: 8,
  },
  bookmarkedButton: {
    backgroundColor: "rgba(78, 22, 18, 0.4)", // Slightly more opaque when active
  },
  buttonText: {
    fontSize: 16,
    color: "#4e1612", // Dark brown text
    fontWeight: "bold",
  },
  backButton: {
    position: "absolute",
    top: 50, // Adjust for safe area
    left: 20,
    zIndex: 10, // Ensure it appears above content
    padding: 10,
  },
});
