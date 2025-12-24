import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { supabase } from "../../supabase";
import colors from "../assets/colors";
import { ArrowLeft } from "lucide-react-native";

export default function Thoughts() {
  const { id, title, author, year, publisher, cover, subject, isbn } =
    useLocalSearchParams();
  const router = useRouter();

  const [thoughts, setThoughts] = useState("");
  const [loading, setLoading] = useState(false);

  const handleNext = async () => {
    if (!thoughts.trim()) return;

    Alert.alert("Confirm", "Are you ready to move on?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Yes",
        onPress: async () => {
          try {
            setLoading(true);
            const {
              data: { session },
            } = await supabase.auth.getSession();
            const accessToken = session?.access_token;

            if (!accessToken) throw new Error("No access token");

            // Always send `isbn` (null if missing) and `text` (not `thoughts`)
            const payload = {
              id,
              title,
              author,
              year,
              publisher,
              cover,
              subject,
              isbn: isbn ?? null,
              text: thoughts.trim(),
            };

            const res = await fetch(
              `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/compare-init`,
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${accessToken}`,
                },
                body: JSON.stringify(payload),
              }
            );

            if (!res.ok) {
              const err = await res.json();
              throw new Error(err.error || "Failed to init comparison");
            }

            const data = await res.json();

            // Navigate to comparisons page with first comparison
            router.push({
              pathname: "/books/comparisons",
              params: {
                comparisonId: data.comparisonId,
                bookA: JSON.stringify({
                  isbn: isbn ?? "",
                  title: title ?? "",
                  cover_url: cover ?? null,
                }),
                bookB: JSON.stringify({
                  isbn: data.book?.isbn ?? "",
                  title: data.book?.title ?? "",
                  cover_url: data.book?.cover_url ?? null,
                }),
              },
            });

          } catch (err: any) {
            Alert.alert("Error", err.message);
          } finally {
            setLoading(false);
          }
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.select({ ios: "padding", android: undefined })}
      style={styles.container}
    >
      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <ArrowLeft size={28} color={colors.coffee} />
      </TouchableOpacity>
      <Text style={styles.prompt}>What did you think of "{title}"?</Text>
      <TextInput
        style={styles.input}
        multiline
        textAlignVertical="top"
        maxLength={500}
        placeholder="Write your thoughts here..."
        placeholderTextColor="#888"
        value={thoughts}
        onChangeText={setThoughts}
      />
      <Text style={styles.charCount}>{thoughts.length}/500</Text>
    
      <View style={styles.buttonRow}>
        <TouchableOpacity
          style={[styles.nextButton, !thoughts.trim() && styles.disabled]}
          disabled={!thoughts.trim() || loading}
          onPress={handleNext}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.nextText}>Next →</Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bm_white,
    padding: 20,
    paddingTop: 80,
  },
  prompt: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
    textAlign: "center",
  },
  input: {
    backgroundColor: "#f2f2f2",
    height: 220,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: "#000",
  },
  charCount: {
    alignSelf: "flex-end",
    marginTop: 5,
    fontSize: 12,
    color: "#888",
  },
  buttonRow: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 30,
  },
  nextButton: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    backgroundColor: colors.camel,
    borderRadius: 8,
  },
  disabled: {
    opacity: 0.5,
  },
  nextText: {
    fontWeight: "600",
    color: "white",
  },
  backButton: { position: "absolute", top: 50, left: 20, zIndex: 10, padding: 10 }
});