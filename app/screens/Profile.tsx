import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  FlatList,
  StyleSheet,
  Button,
  TouchableOpacity,
} from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { useAuth } from '../AuthProvider';
import { supabase } from '../../supabase';
import {
  useFocusEffect,
  useNavigation,
} from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../assets/types';

/* --------------------------------------------------------- */
// helpers
const getRatingColor = (score: number) => {
  const hue = ((score - 1) / 9) * 120;
  return `hsl(${hue}, 70%, 50%)`;
};

const getBookCoverUrl = (
  filepath: string | null,
  fallbackUrl: string | null,
) => {
  if (filepath) {
    return supabase.storage.from('covers').getPublicUrl(filepath).data.publicUrl;
  }
  return fallbackUrl ?? null;
};

/* --------------------------------------------------------- */
// Types
interface Book {
  isbn: string;
  title: string;
  genres: string[];
  cover_bucket_filepath: string | null;
  cover_url: string | null;
  author: string;
  publisher: string;
  year: number;
}

interface UserBookRow {
  isbn: string;
  score: number;
  books: Book;
}

interface FollowCounts {
  followers: number;
  following: number;
}

/* --------------------------------------------------------- */
const Profile: React.FC = () => {
  const { user, signOut } = useAuth();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [errorText, setErrorText] = useState('');
  const [userBooks, setUserBooks] = useState<UserBookRow[]>([]);
  const [favoriteGenres, setFavoriteGenres] = useState<string[]>([]);
  const [bio, setBio] = useState('');
  const [profilePicPath, setProfilePicPath] = useState<string | null>(null);
  const [followCounts, setFollowCounts] = useState<FollowCounts | null>(null);
  const username = user?.user_metadata.display_name ?? 'Unknown User';
  const [displayName, setDisplayName] = useState('');

  /* ---------- sign‑out ---------- */
  const handleSignOut = async () => {
    setErrorText('');
    const { error } = await signOut();
    if (error) setErrorText(error.message);
  };

  /* ---------- profile, books, genres, followers fetching ---------- */
  const fetchUserProfile = useCallback(async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from('users')
        .select('display_name, bio, profile_pic')
        .eq('id', user.id)
        .single();
      if (error) throw error;
      if (data) {
        setBio(data.bio);
        setProfilePicPath(data.profile_pic);
        setDisplayName(data.display_name);
      }
    } catch (err: any) {
      setErrorText(err.message);
    }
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

  const fetchUserBooks = useCallback(async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from('user_books')
        .select(
          `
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
        `,
        )
        .eq('user_id', user.id)
        .order('score', { ascending: false });

      if (error) throw error;
      if (data) setUserBooks(data as unknown as UserBookRow[]);
    } catch (err: any) {
      setErrorText(err.message);
    }
  }, [user]);

  const fetchFollowCounts = useCallback(async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .rpc('get_follow_counts', { target: user.id })
        .single();
      if (error) throw error;
      if (data) setFollowCounts(data as FollowCounts);
    } catch (err: any) {
      setErrorText(err.message);
    }
  }, [user]);

  /* ---------- initial fetch ---------- */
  useEffect(() => {
    fetchUserProfile();
    fetchFavoriteGenres();
    fetchUserBooks();
    fetchFollowCounts();
  }, [fetchUserProfile, fetchFavoriteGenres, fetchUserBooks, fetchFollowCounts]);

  /* ---------- refetch when screen gains focus ---------- */
  useFocusEffect(
    useCallback(() => {
      fetchUserProfile();
      fetchFavoriteGenres();
      fetchUserBooks();
      fetchFollowCounts();
    }, [fetchUserProfile, fetchFavoriteGenres, fetchUserBooks, fetchFollowCounts]),
  );

  /* ---------- helpers ---------- */
  const getProfileImageUri = () => {
    if (!profilePicPath) return null;
    return supabase.storage.from('avatars').getPublicUrl(profilePicPath).data
      .publicUrl;
  };

  /* --------------------------- render --------------------------- */
  return (
    <View style={styles.container}>
      {/* sign‑out */}
      <View style={styles.signOutButton}>
        <Button title="Sign Out" onPress={handleSignOut} />
      </View>
      {errorText ? <Text style={styles.error}>{errorText}</Text> : null}

      {/* user profile info */}
      <View style={styles.profileContainer}>
        <Image
          source={
            getProfileImageUri()
              ? { uri: getProfileImageUri()! }
              : require('../assets/placeholders/bookmark_pfp.jpg')
          }
          style={styles.profilePic}
        />
        <View style={styles.userInfo}>
          {/* username + edit */}
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View>
                <Text style={styles.displayName}>{displayName || 'Unknown User'}</Text>
                <Text style={styles.usernameText}>@{user?.user_metadata.username || user?.email?.split("@")[0]}</Text>
            </View>
            <TouchableOpacity
              onPress={() =>
                navigation.navigate('EditProfile', {
                  bio,
                  profilePicUri: getProfileImageUri(),
                })
              }
            >
              <FontAwesome
                name="pencil"
                size={18}
                color="gray"
                style={{ marginLeft: 8 }}
              />
            </TouchableOpacity>
          </View>
          <Text style={styles.bio}>{bio}</Text>
        </View>
      </View>
      
      {/* followers / following */}
      <View style={styles.followContainer}>
        <View style={styles.followColumn}>
          <Text style={styles.followLabel}>Followers</Text>
          <Text style={styles.followNumber}>{followCounts?.followers ?? 0}</Text>
        </View>
        <View style={styles.followColumn}>
          <Text style={styles.followLabel}>Following</Text>
          <Text style={styles.followNumber}>{followCounts?.following ?? 0}</Text>
        </View>
      </View>
      {/* stats */}
      <View style={styles.statsContainer}>
        <View style={styles.statRow}>
          <Text style={styles.statCategory}>Top Genres</Text>
          <Text style={styles.statValue}>
            {favoriteGenres.length > 0 ? favoriteGenres.join(', ') : 'Not enough books added'}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={styles.statCategory}>Books Read</Text>
          <Text style={styles.statValue}>{userBooks.length}</Text>
        </View>
      </View>

      {/* bookshelf header */}
      <View style={styles.headerContainer}>
        <FontAwesome name="book" size={20} color="#000" style={styles.bookIcon} />
        <Text style={styles.readingListHeader}>My Bookshelf</Text>
      </View>
      <View style={styles.headerSeparator} />

      <FlatList
        data={userBooks}
        keyExtractor={(item) => item.isbn}
        contentContainerStyle={{ paddingBottom: 80 }}
        renderItem={({ item }) => {
          const book = item.books;
          const cover = getBookCoverUrl(
            book.cover_bucket_filepath,
            book.cover_url,
          );

          return (
            <View>
              <View style={styles.bookItem}>
                <Image
                  source={
                    cover ? { uri: cover } : require('../assets/placeholders/missing_book.png')
                  }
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

export default Profile;

/* -------------------------------- styles -------------------------------- */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 20, paddingTop: 90 },
  signOutButton: { position: 'absolute', top: 40, right: 20 },
  error: { color: 'red', marginBottom: 8, fontSize: 14 },
  profileContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  profilePic: { width: 80, height: 80, borderRadius: 40, marginRight: 15 },
  userInfo: { flex: 1 },
  displayName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#000'
  },
  usernameText: {
    fontSize: 16,
    color: '#555',
    marginLeft: 4,
  },
  followContainer: { flexDirection: 'row', marginBottom: 4 },
  followColumn: { alignItems: 'center', marginHorizontal: 20 },
  followLabel: { fontSize: 15, fontWeight: 'bold', color: '#000' },
  followNumber: { fontSize: 15, color: '#000' },
  bio: { fontSize: 14, color: '#000' },
  statsContainer: { marginBottom: 20 },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  statCategory: { fontSize: 16, fontWeight: 'bold', color: '#000' },
  statValue: { fontSize: 16, color: '#000' },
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
