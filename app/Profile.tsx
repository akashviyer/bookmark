import React, { useState } from 'react';
import { View, Text, Image, FlatList, StyleSheet, Button } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { useAuth } from './AuthProvider'; // Make sure the path is correct
import colors from "@/assets/colors";

interface Book {
  id: string;
  title: string;
  author: string;
  genre: string;
  coverUrl: any;
  rating: number;
}

const books: Book[] = [
  { id: '1', title: 'Six of Crows', author: 'Leigh Bardugo', genre: 'Fantasy, Romance, Young Adult', coverUrl: require('../assets/placeholders/book1.png'), rating: 9.8 },
  { id: '2', title: 'Throne of Glass', author: 'Sarah J. Maas', genre: 'High Fantasy, Romance', coverUrl: require('../assets/placeholders/book2.png'), rating: 7.3 },
  { id: '3', title: 'Tomorrow and Tomorrow and Tomorrow', author: 'Gabrielle Zevin', genre: 'Contemporary, Coming-Of-Age, Romance, Literary Fiction', coverUrl: require('../assets/placeholders/book3.png'), rating: 4.5 },
];

const getRatingColor = (rating: number) => {
  const hue = ((rating - 1) / 9) * 120;
  return `hsl(${hue}, 70%, 50%)`;
};

const Profile: React.FC = () => {
  const { signOut } = useAuth(); // ✅ Now correctly called inside the component
  const [errorText, setErrorText] = useState('');

  const handleSignOut = async () => {
    setErrorText('');
    const { error } = await signOut();
    if (error) {
      setErrorText(error.message);
    }
  };

  return (
    <View style={styles.container}>
      <Button title="Sign Out" onPress={handleSignOut} />
      {errorText ? <Text style={styles.error}>{errorText}</Text> : null}

      {/* Profile Info */}
      <View style={styles.profileContainer}>
        <Image source={require('../assets/placeholders/bookmark_pfp.jpg')} style={styles.profilePic} />
        <View style={styles.userInfo}>
          <Text style={styles.username}>Billy Joel</Text>
          <Text style={styles.bio}>i lik bock</Text>
        </View>
      </View>

      {/* Stats Section */}
      <View style={styles.statsContainer}>
        <View style={styles.statRow}>
          <Text style={styles.statCategory}>Genres</Text>
          <Text style={styles.statValue}>Fiction, Sci-Fi, Mystery</Text>
        </View>
        <View style={styles.statRow}>
          <Text style={styles.statCategory}>Books Read</Text>
          <Text style={styles.statValue}>34</Text>
        </View>
      </View>

      {/* Reading List Header */}
      <View style={styles.headerContainer}>
        <FontAwesome name="book" size={20} color="#000" style={styles.bookIcon} />
        <Text style={styles.readingListHeader}>My Marked Books</Text>
      </View>
      <View style={styles.headerSeparator} />

      {/* Book List */}
      <FlatList
        data={books}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View>
            <View style={styles.bookItem}>
              <Image source={item.coverUrl} style={styles.bookCover} />
              <View style={styles.bookInfo}>
                <Text style={styles.bookTitle}>{item.title} </Text>
                <Text style={styles.bookAuthor}>{item.author}</Text>
              </View>
              <Text style={[styles.ratingText, { color: getRatingColor(item.rating) }]}>
                {item.rating.toFixed(1)}
              </Text>
            </View>
            <View style={styles.separator} />
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 20, paddingTop: 40},
  error: { color: 'red', marginBottom: 8, fontSize: 14 },
  profileContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  profilePic: { width: 80, height: 80, borderRadius: 40, marginRight: 15 },
  userInfo: { flex: 1 },
  username: { fontSize: 22, fontWeight: 'bold', color: '#000' },
  bio: { fontSize: 14, color: '#000' },
  statsContainer: { marginBottom: 20 },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  statCategory: { fontSize: 16, fontWeight: 'bold', color: '#000' },
  statValue: { fontSize: 16, fontWeight: 'bold', color: '#000' },
  headerContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 5 },
  bookIcon: { marginRight: 8 },
  readingListHeader: { fontSize: 18, fontWeight: 'bold', color: '#000' },
  headerSeparator: { height: 1, backgroundColor: '#000', marginVertical: 5 },
  bookItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  bookCover: { width: 60, height: 90, borderRadius: 2, marginRight: 10 },
  bookInfo: { flex: 1 },
  bookTitle: { fontSize: 16, fontWeight: 'bold', color: '#000', marginBottom: 5 },
  bookAuthor: { fontSize: 13, color: '#333' },
  bookGenre: { fontSize: 12, color: '#666' },
  ratingText: { fontSize: 16, fontWeight: 'bold' },
  separator: { height: 1, backgroundColor: '#ddd', marginVertical: 5 },
});

export default Profile;
