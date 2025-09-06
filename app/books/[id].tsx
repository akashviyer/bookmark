import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { ArrowLeft } from "lucide-react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { supabase } from "../../supabase";
import { useAuth } from "../AuthProvider";
import colors from "../assets/colors";

export default function BookDetails() {
  const { id, title, author, year, publisher, cover, subject, isbn } =
    useLocalSearchParams();
  const router = useRouter();
  const { user } = useAuth();

  const [isBookAdded, setIsBookAdded] = useState(false);
  const [loading, setLoading] = useState(true);

  // Check if user already added book
  useEffect(() => {
    const checkBook = async () => {
      if (!user) {
        // No user → stop loading, button should be usable (or could redirect to login)
        setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from("user_books")
          .select("isbn")
          .eq("user_id", user.id)
          .eq("isbn", isbn)
          .maybeSingle();

        if (error) {
          console.error("Error checking book:", error);
        }

        setIsBookAdded(!!data);
      } catch (err) {
        console.error("Unexpected error checking book:", err);
      } finally {
        setLoading(false);
      }
    };

    checkBook();
  }, [user, isbn]);

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <ArrowLeft size={28} color={colors.coffee} />
      </TouchableOpacity>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {typeof cover === "string" ? (
          <Image source={{ uri: cover }} style={styles.bookCover} />
        ) : (
          <View style={styles.noCover} />
        )}

        <Text style={styles.title}>{title}</Text>
        <Text style={styles.author}>{author}</Text>
        <Text style={styles.info}>Published: {year}</Text>
        <Text style={styles.info}>{subject}</Text>

        <View style={styles.buttonsContainer}>
          <TouchableOpacity
            style={[
              styles.button,
              isBookAdded && { backgroundColor: "#ccc" },
            ]}
            disabled={isBookAdded || loading}
            onPress={() =>
              router.push({
                pathname: "/books/thoughts",
                params: {
                  id,
                  title,
                  author,
                  year,
                  publisher,
                  cover,
                  subject,
                  isbn,
                },
              })
            }
          >
            {loading ? (
              <ActivityIndicator color={colors.coffee} />
            ) : (
              <Text style={styles.buttonText}>
                {isBookAdded ? "Already Added" : "Add & Continue"}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bm_white, paddingTop: 70 },
  scrollContent: { padding: 20, alignItems: "center", paddingTop: 50 },
  bookCover: { width: 165, height: 250, marginBottom: 20 },
  noCover: { width: 150, height: 220, backgroundColor: "#ccc", marginBottom: 20 },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 5,
  },
  author: { fontSize: 18, textAlign: "center", marginBottom: 10 },
  info: { fontSize: 13, textAlign: "center", color: "#333", marginBottom: 4 },
  buttonsContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 20,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 8,
    backgroundColor: colors.camel,
  },
  buttonText: { fontSize: 16, color: "white", fontWeight: "bold" },
  backButton: { position: "absolute", top: 50, left: 20, zIndex: 10, padding: 10 },
});