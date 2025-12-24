import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { supabase } from "../../supabase";
import colors from "../assets/colors";
import { ArrowLeft } from "lucide-react-native";

type ComparisonBook = {
  isbn: string;
  title: string;
  cover_url: string | null;
};

type ComparisonData = {
  comparisonId: string;
  bookA: ComparisonBook;
  bookB: ComparisonBook;
  done?: boolean;
  enjoymentScore?: number;
};

export default function Comparisons() {
  const { comparisonId, bookA, bookB } = useLocalSearchParams<{
  comparisonId: string;
  bookA: string;
  bookB: string;
}>();

  const router = useRouter();

  const [comparison, setComparison] = useState<ComparisonData | null>(null);
  const [loading, setLoading] = useState(false);

  // Fetch first comparison from compare-init param
  useEffect(() => {
    if (!comparisonId || !bookA || !bookB) return;
    try {
      const parsedA: ComparisonBook = JSON.parse(bookA);
      const parsedB: ComparisonBook = JSON.parse(bookB);

      setComparison({
        comparisonId,
        bookA: parsedA,
        bookB: parsedB,
      });
    } catch (err) {
      console.error("❌ Failed to parse book params:", err);
    }
  }, [comparisonId, bookA, bookB]);


  const handleChoice = async (winner: "A" | "B") => {
    if (!comparison) return;
    try {
      setLoading(true);

      const session = await supabase.auth.getSession();
      const accessToken = session.data.session?.access_token;
      if (!accessToken) throw new Error("Not signed in");

      const res = await fetch(
        `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/compare-next`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            comparisonId: comparison.comparisonId,
            winner,
          }),
        }
      );

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to get next comparison");
      }

      const data: ComparisonData = await res.json();
      setComparison(data);
    } catch (err: any) {
      Alert.alert("Error", err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!comparison) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.camel} />
        <Text style={{ marginTop: 10 }}>Loading comparison...</Text>
      </View>
    );
  }

  if (comparison.done) {
    return (
      <View style={styles.center}>
        <Text style={styles.finalText}>🎉 Done!</Text>
        <Text style={styles.finalScore}>
          Your enjoyment score: {comparison.enjoymentScore?.toFixed(1)}
        </Text>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.push("/")}
        >
          <Text style={styles.backText}>Back to Feed</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <ArrowLeft size={28} color={colors.coffee} />
      </TouchableOpacity>
      <Text style={styles.header}>Which book did you enjoy more?</Text>

      <View style={styles.row}>
        <TouchableOpacity
          style={styles.card}
          onPress={() => handleChoice("A")}
          disabled={loading}
        >
          {comparison.bookA.cover_url ? (
            <Image
              source={{ uri: comparison.bookA.cover_url }}
              style={styles.cover}
            />
          ) : (
            <View style={styles.noCover} />
          )}
          <Text style={styles.title}>{comparison.bookA.title}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.card}
          onPress={() => handleChoice("B")}
          disabled={loading}
        >
          {comparison.bookB.cover_url ? (
            <Image
              source={{ uri: comparison.bookB.cover_url }}
              style={styles.cover}
            />
          ) : (
            <View style={styles.noCover} />
          )}
          <Text style={styles.title}>{comparison.bookB.title}</Text>
        </TouchableOpacity>
      </View>

      {loading && <ActivityIndicator style={{ marginTop: 20 }} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bm_white, paddingTop: 80 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
  },
  row: { flexDirection: "row", justifyContent: "space-around", marginTop: 20 },
  card: {
    alignItems: "center",
    padding: 10,
    width: "40%",
    backgroundColor: "#fff",
    borderRadius: 8,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 2,
  },
  cover: { width: 120, height: 180, borderRadius: 4, marginBottom: 10 },
  noCover: {
    width: 120,
    height: 180,
    backgroundColor: "#ddd",
    marginBottom: 10,
  },
  title: { fontSize: 14, fontWeight: "600", textAlign: "center" },
  finalText: { fontSize: 24, fontWeight: "bold", marginBottom: 10 },
  finalScore: { fontSize: 18, marginBottom: 20 },
  backButton: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    backgroundColor: colors.camel,
    borderRadius: 8,
  },
  backText: { color: "white", fontWeight: "bold" },
});
