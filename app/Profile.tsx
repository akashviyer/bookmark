import React, { useState } from 'react';
import { View, Text, Image, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';

interface Book {
  id: string;
  title: string;
  description: string;
  coverUrl: any;
  rating: number;
}

const books: Book[] = [
  { id: '1', title: 'Book Title 1', description: 'A short summary of the book.', coverUrl: require('../assets/placeholders/book1.png'), rating: 9 },
  { id: '2', title: 'Book Title 2', description: 'Another short summary.', coverUrl: require('../assets/placeholders/book2.png'), rating: 7 },
  { id: '3', title: 'Book Title 3', description: 'Yet another summary.', coverUrl: require('../assets/placeholders/book3.png'), rating: 4 },
];

const getRatingColor = (rating: number) => {
  if (rating >= 9) return '#FFD700'; // Gold
  if (rating >= 7) return '#32CD32'; // Green
  if (rating >= 5) return '#1E90FF'; // Blue
  if (rating >= 3) return '#FFA500'; // Orange
  return '#FF4500'; // Red
};

const Profile: React.FC = () => {
  const [isFollowing, setIsFollowing] = useState(false);

  return (
    <View style={styles.container}>
      {/* Profile Info */}
      <View style={styles.profileContainer}>
        <Image source={require('../assets/placeholders/profile-placeholder.png')} style={styles.profilePic} />
        <View style={styles.userInfo}>
          <Text style={styles.username}>User Name</Text>
          <Text style={styles.bio}>This is a short bio about the user.</Text>
        </View>
        <TouchableOpacity onPress={() => setIsFollowing(!isFollowing)} style={styles.heartButton}>
          <FontAwesome name={isFollowing ? 'heart' : 'heart-o'} size={24} color="red" />
        </TouchableOpacity>
      </View>

      {/* Stats Section */}
      <View style={styles.statsContainer}>
        <Text style={styles.statItem}>📖 Top Genres: Fiction, Sci-Fi, Mystery</Text>
        <Text style={styles.statItem}>📄 Pages Read: 12,345</Text>
        <Text style={styles.statItem}>📚 Books Read: 50</Text>
      </View>

      {/* Book List */}
      <FlatList
        data={books}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.bookItem}>
            <Image source={item.coverUrl} style={styles.bookCover} />
            <View style={styles.bookInfo}>
              <Text style={styles.bookTitle}>{item.title}</Text>
              <Text style={styles.bookDescription}>{item.description}</Text>
              <View style={[styles.ratingBadge, { backgroundColor: getRatingColor(item.rating) }]}>
                <Text style={styles.ratingText}>{item.rating}/10</Text>
              </View>
            </View>
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9f5eb', padding: 20 },
  profileContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  profilePic: { width: 80, height: 80, borderRadius: 40, marginRight: 15 },
  userInfo: { flex: 1 },
  username: { fontSize: 22, fontWeight: 'bold', color: '#8e5f3a' },
  bio: { fontSize: 14, color: '#4e1612' },
  heartButton: { marginLeft: 10 },
  statsContainer: { marginBottom: 20 },
  statItem: { fontSize: 16, color: '#8e5f3a', marginBottom: 5 },
  bookItem: { flexDirection: 'row', backgroundColor: '#fff', padding: 10, borderRadius: 10, marginBottom: 10 },
  bookCover: { width: 60, height: 90, borderRadius: 5, marginRight: 10 },
  bookInfo: { flex: 1 },
  bookTitle: { fontSize: 16, fontWeight: 'bold', color: '#4e1612' },
  bookDescription: { fontSize: 14, color: '#8e5f3a' },
  ratingBadge: { padding: 5, borderRadius: 5, alignSelf: 'flex-start', marginTop: 5 },
  ratingText: { color: '#fff', fontWeight: 'bold' },
});

export default Profile;