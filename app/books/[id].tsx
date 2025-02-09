import { useLocalSearchParams } from "expo-router";
import { View, Text, Image, StyleSheet, ScrollView } from "react-native";

export default function BookDetails() {
  const { title, author, year, publisher, cover, subject } = useLocalSearchParams();

  const coverUri = Array.isArray(cover) ? cover[0] : cover;

  return (
    <ScrollView style={styles.container}>
      {cover ? <Image source={{ uri: coverUri }} style={styles.bookCover} /> : <View style={styles.noCover} />}
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.author}>{author}</Text>
      <Text>Published: {year}</Text>
      <Text>Publisher: {publisher}</Text>
      <Text>Genres: {subject}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: "#f9f5eb", paddingTop: 60 },
  bookCover: { width: 150, height: 220, alignSelf: "center", marginBottom: 20 },
  noCover: { width: 150, height: 220, backgroundColor: "#ccc", alignSelf: "center", marginBottom: 20 },
  title: { fontSize: 22, fontWeight: "bold", textAlign: "center", marginBottom: 10 },
  author: { fontSize: 18, fontStyle: "italic", textAlign: "center", marginBottom: 10 },
});
