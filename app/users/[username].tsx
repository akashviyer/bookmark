import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { FontAwesome } from '@expo/vector-icons';
import { ArrowLeft } from 'lucide-react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../supabase';

const getRatingColor = (score: number) => {
  const hue = ((score - 1) / 9) * 120;
  return `hsl(${hue}, 70%, 50%)`;
};

const getBookCoverUrl = (filepath: string | null, fallbackUrl: string | null) => {
  if (filepath) {
    return supabase.storage.from('covers').getPublicUrl(filepath).data.publicUrl;
  }
  return fallbackUrl ?? null;
};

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

const UserProfile: React.FC = () => {
  const router = useRouter();
  const { username, display_name, avatar_url, user_id: target_user_id } = useLocalSearchParams();
  const [bio, setBio] = useState('');
  const [userBooks, setUserBooks] = useState<UserBookRow[]>([]);
  const [favoriteGenres, setFavoriteGenres] = useState<string[]>([]);
  const [followCounts, setFollowCounts] = useState<FollowCounts | null>(null);
  const [profilePicUrl, setProfilePicUrl] = useState<string | null>(null);
  const [isFollowing, setIsFollowing] = useState<boolean | null>(null);
  const [loadingFollow, setLoadingFollow] = useState(false);
  const fetchUserProfile = useCallback(async () => {
    const { data, error } = await supabase
      .from('users')
      .select('id, bio')
      .eq('username', username)
      .single();

    if (!error && data) {
      setBio(data.bio);
      setProfilePicUrl(typeof avatar_url === 'string' ? avatar_url : null);
      return data.id;
    }
  }, [username, avatar_url]);


  const fetchFollowStatus = useCallback(async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    const currentUserId = sessionData.session?.user.id;
    if (!currentUserId || !target_user_id) return;

    const { data: existing } = await supabase
      .from('followers')
      .select('*')
      .eq('follower', currentUserId)
      .eq('followee', target_user_id)
      .maybeSingle();

    setIsFollowing(!!existing);
  }, [target_user_id]);

  const toggleFollow = useCallback(async () => {
    setLoadingFollow(true);
    const session = await supabase.auth.getSession();
    const accessToken = session.data.session?.access_token;

    const res = await fetch(`${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/handle-follow-unfollow`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ target_user_id }),
    });

    if (res.ok) {
      // Re-fetch the ground truth from the DB after toggling
      await fetchFollowStatus();
    }

    setLoadingFollow(false);
  }, [target_user_id, fetchFollowStatus]);

  const fetchProfileData = useCallback(async () => {
    const userId = await fetchUserProfile();
    if (!userId) return;

    const [{ data: books }, { data: genres }, { data: counts }] = await Promise.all([
      supabase
        .from('user_books')
        .select(`isbn, score, books (isbn, title, genres, cover_bucket_filepath, cover_url, author, publisher, year)`) 
        .eq('user_id', userId)
        .order('score', { ascending: false }),

      supabase.rpc('get_favorite_genres', { user_id: userId }),

      supabase.rpc('get_follow_counts', { target: userId }),
    ]);

    if (books) setUserBooks(books as unknown as UserBookRow[]);
    if (genres) setFavoriteGenres(genres);
    if (counts) setFollowCounts(counts);
  }, [fetchUserProfile]);

  useEffect(() => {
    fetchProfileData();
    fetchFollowStatus();
  }, [fetchProfileData, fetchFollowStatus]);

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <ArrowLeft size={28} color="#4e1612" />
      </TouchableOpacity>

      <View style={styles.profileContainer}>
        <ExpoImage
          source={
            profilePicUrl
              ? { uri: profilePicUrl }
              : require('../assets/placeholders/bookmark_pfp.jpg')
          }
          style={styles.profilePic}
        />
        <View style={styles.userInfo}>
          <Text style={styles.displayName}>{display_name}</Text>
          <Text style={styles.usernameText}>@{username}</Text>
          <Text style={styles.bio}>{bio}</Text>
        </View>
      </View>

      {isFollowing !== null && (
        <TouchableOpacity
          style={styles.followButton}
          onPress={toggleFollow}
          disabled={loadingFollow}
        >
          {loadingFollow ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.followButtonText}>
              {isFollowing ? 'Unfollow' : 'Follow'}
            </Text>
          )}
        </TouchableOpacity>
      )}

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

      <View style={styles.statsContainer}>
        <View style={styles.statRow}>
          <Text style={styles.statCategory}>Top Genres</Text>
          <Text style={styles.statValue}>
            {favoriteGenres.length > 0 ? favoriteGenres.join(', ') : 'Not enough data'}
          </Text>
        </View>
        <View style={styles.statRow}>
          <Text style={styles.statCategory}>Books Read</Text>
          <Text style={styles.statValue}>{userBooks.length}</Text>
        </View>
      </View>

      <View style={styles.headerContainer}>
        <FontAwesome name="book" size={20} color="#000" style={styles.bookIcon} />
        <Text style={styles.readingListHeader}>Bookshelf</Text>
      </View>
      <View style={styles.headerSeparator} />

      <FlatList
        data={userBooks}
        keyExtractor={(item) => item.isbn}
        contentContainerStyle={{ paddingBottom: 80 }}
        renderItem={({ item }) => {
          const book = item.books;
          const cover = getBookCoverUrl(book.cover_bucket_filepath, book.cover_url);

          return (
            <View>
              <View style={styles.bookItem}>
                <ExpoImage
                  source={cover ? { uri: cover } : require('../assets/placeholders/missing_book.png')}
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

export default UserProfile;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 20, paddingTop: 90 },
  backButton: { position: 'absolute', top: 50, left: 20, zIndex: 10, padding: 10 },
  profileContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  profilePic: { width: 80, height: 80, borderRadius: 40, marginRight: 15 },
  userInfo: { flex: 1 },
  displayName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#000',
  },
  usernameText: {
    fontSize: 14,
    color: 'gray',
    marginTop: 2,
  },
  bio: { fontSize: 14, color: '#000' },
  followButton: {
    alignSelf: 'center',
    backgroundColor: '#4e1612',
    paddingVertical: 8,
    paddingHorizontal: 24,
    borderRadius: 20,
    marginBottom: 10,
  },
  followButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  followContainer: { flexDirection: 'row', marginBottom: 4, justifyContent: 'center' },
  followColumn: { alignItems: 'center', marginHorizontal: 20 },
  followLabel: { fontSize: 15, fontWeight: 'bold', color: '#000' },
  followNumber: { fontSize: 15, color: '#000' },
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
