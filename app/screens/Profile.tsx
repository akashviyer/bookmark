import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, Image, FlatList, StyleSheet, Button, TouchableOpacity } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { useAuth } from '../AuthProvider'; // Adjust path
import { supabase } from '../../supabase'; // Adjust path
import { useFocusEffect } from '@react-navigation/native';
import colors from '../assets/colors'; // If you're using this for theming

// For color-coding the user score (or rating)
const getRatingColor = (score: number) => {
  // Example: scale from 1–10 mapped to hue range [0..120]
  const hue = ((score - 1) / 9) * 120;
  return `hsl(${hue}, 70%, 50%)`;
};

// Represents the `books` table structure
interface Book {
  isbn: string;
  title: string;
  genres: string[]; 
  cover_bucket_filepath: string | null; // Path in storage
  cover_url: string | null; // Fallback URL (e.g., Open Library)
  author: string;
  publisher: string;
  year: number;
}

// Represents a row in `user_books` joined with its `books` record
interface UserBookRow {
  isbn: string;     // from user_books
  score: number;    // from user_books
  books: Book;      // joined book row
}

// Function to determine which cover URL to use
const getBookCoverUrl = (filepath: string | null, fallbackUrl: string | null) => {
  if (filepath) {
    return supabase.storage.from('covers').getPublicUrl(filepath).data.publicUrl;
  }
  return fallbackUrl || null; // Use Open Library or another source if no storage path exists
};

const Profile: React.FC = () => {
  const { user, signOut } = useAuth();
  const [errorText, setErrorText] = useState('');
  const [userBooks, setUserBooks] = useState<UserBookRow[]>([]);
  const [favoriteGenres, setFavoriteGenres] = useState<string[]>([]);
  const [bio, setBio] = useState('');
  const username = user?.user_metadata.display_name ?? 'Unknown User';

  // Handle sign out
  const handleSignOut = async () => {
    setErrorText('');
    const { error } = await signOut();
    if (error) {
      setErrorText(error.message);
    }
  };

  // Fetch user's bio from Supabase
  useEffect(() => {
    if (!user) return;

    const fetchBio = async () => {
      try {
        const { data, error } = await supabase
          .from('users')
          .select('bio')
          .eq('id', user.id)
          .single();

        if (error) throw error;
        if (!data) return;

        setBio(data.bio);
      } catch (err: any) {
        setErrorText(err.message);
      }
    };

    fetchBio();
  }, [user]);


  const fetchFavoriteGenres = useCallback(async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase.rpc('get_favorite_genres', {
        user_id: user.id,
      });
      if (error) throw error;
      setFavoriteGenres(data ?? []);
    } catch (err: any) {
      setErrorText(err.message);
    }
  }, [user]);

  // Fetch user's marked books from Supabase
  const fetchUserBooks = useCallback(async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('user_books')
        .select(`
          isbn,
          score,
          books (
            isbn,
            title,
            genres,
            cover_bucket_filepath,
            cover_url,
            author,
            publisher,
            year
          )
        `)
        .eq('user_id', user.id)
        .order('score', { ascending: false });

      if (error) throw error;
      if (!data) return;

      setUserBooks(data as unknown as UserBookRow[]);
    } catch (err: any) {
      setErrorText(err.message);
    }
  }, [user]);

  useEffect(() => {
    fetchFavoriteGenres();
    fetchUserBooks();
  }, [fetchFavoriteGenres, fetchUserBooks]);

  useFocusEffect(
    useCallback(() => {
      fetchFavoriteGenres();
      fetchUserBooks();
    }, [fetchFavoriteGenres, fetchUserBooks])
  );

  return (
    <View style={styles.container}>
      <View style={styles.signOutButton}>
        <Button title="Sign Out" onPress={handleSignOut} />
      </View>
      {errorText ? <Text style={styles.error}>{errorText}</Text> : null}

      {/* Profile Info */}
      <View style={styles.profileContainer}>
        <Image
          source={require('../assets/placeholders/bookmark_pfp.jpg')}
          style={styles.profilePic}
        />
        <View style={styles.userInfo}>
          <Text style={styles.username}>{username}</Text>
          <Text style={styles.bio}>{bio}</Text>
        </View>
      </View>

      {/* Stats Section */}
      <View style={styles.statsContainer}>
        <View style={styles.statRow}>
          <Text style={styles.statCategory}>Top Genres</Text>
          <Text style={styles.statValue}>{favoriteGenres.length > 0 ? favoriteGenres.join(', ') : 'Not enough data'}</Text>
        </View>
        <View style={styles.statRow}>
          <Text style={styles.statCategory}>Books Read</Text>
          <Text style={styles.statValue}>{userBooks.length}</Text>
        </View>
      </View>

      {/* Reading List Header */}
      <View style={styles.headerContainer}>
        <FontAwesome name="book" size={20} color="#000" style={styles.bookIcon} />
        <Text style={styles.readingListHeader}>My Bookshelf</Text>
      </View>
      <View style={styles.headerSeparator} />

      {/* Book List */}
      <FlatList
        data={userBooks}
        keyExtractor={(item) => item.isbn}
        contentContainerStyle={{ paddingBottom: 80 }}
        renderItem={({ item }) => {
          const book = item.books;
          const fileName = book.cover_bucket_filepath ? book.cover_bucket_filepath.split('/').pop() ?? null : null;
          const bookCoverUrl = getBookCoverUrl(fileName, book.cover_url);

          return (
            <View>
              <View style={styles.bookItem}>
                <Image
                  source={bookCoverUrl ? { uri: bookCoverUrl } : require('../assets/placeholders/missing_book.png')}
                  style={styles.bookCover}
                />
                <View style={styles.bookInfo}>
                  <Text style={styles.bookTitle}>{book.title}</Text>
                  <Text style={styles.bookAuthor}>{book.author}</Text>
                </View>

                <Text style={[styles.ratingText, { color: getRatingColor(item.score) }]}>
                  {item.score.toFixed(1)}
                </Text>
              </View>
              <View style={styles.separator} />
            </View>
          );
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 20, paddingTop: 90 },
  signOutButton: { position: 'absolute', top: 40, right: 20 },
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
  ratingText: { fontSize: 16, fontWeight: 'bold' },
  separator: { height: 1, backgroundColor: '#ddd', marginVertical: 5 },
});

export default Profile;
