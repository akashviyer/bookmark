import React from "react";
import {
  View,
  Text,
  FlatList,
  Image,
  ActivityIndicator,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../supabase";
import { Heart, MessageCircle } from "lucide-react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback } from "react";



type FeedItem = {
  id: number;
  user_id: string;
  created_at: string;
  isbn: string;
  activity: string;
  content?: string;
  cover_url?: string;
  cover_bucket_filepath?: string;
};

const fetchFeed = async (): Promise<FeedItem[]> => {
  const session = await supabase.auth.getSession();
  const accessToken = session.data.session?.access_token;

  const res = await fetch(
    `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/retrieve-feed`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  const clone = res.clone();
  let json: any;

  try {
    json = await res.json();
  } catch (e) {
    const fallbackText = await clone.text();
    console.error("Failed to parse feed JSON:", fallbackText);
    throw new Error(`Failed to parse response: ${fallbackText}`);
  }

  if (!res.ok) {
    console.error("Feed fetch failed:", json?.message);
    throw new Error(json?.message || "Failed to load feed");
  }

  return json.items ?? [];
};

const getBookCoverUrl = (filepath: string | null, fallbackUrl: string | null) => {
    console.log("getBookCoverUrl called with:", { filepath, fallbackUrl });
    if (filepath) {
      return supabase.storage.from('covers').getPublicUrl(filepath).data.publicUrl;
    }
    return fallbackUrl || null;
  };
  

const FeedCard: React.FC<{ item: FeedItem }> = ({ item }) => {
    const imageUrl = getBookCoverUrl(item.cover_bucket_filepath ?? null, item.cover_url ?? null);
    console.log("FeedCard rendering item:", item.id, "with imageUrl:", imageUrl);
    return (
      <View style={styles.card}>
        <Image
          source={{ uri: imageUrl ?? undefined }}
          style={styles.cover}
        />
        <View style={{ flex: 1 }}>
          <Text style={styles.username}>{item.activity}</Text>
          {item.content && <Text style={styles.content}>{item.content}</Text>}
          <Text style={styles.timestamp}>
            {new Date(item.created_at).toLocaleString()}
          </Text>
  
          <View style={styles.buttonRow}>
            <TouchableOpacity>
              <Heart size={20} color="gray" />
            </TouchableOpacity>
            <TouchableOpacity style={{ marginLeft: 16 }}>
              <MessageCircle size={20} color="gray" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };
    

const UserFeedScreen: React.FC = () => {
  const queryClient = useQueryClient();

  const {
    data: feed,
    isLoading,
    error,
  } = useQuery<FeedItem[], Error>({
    queryKey: ["feed"],
    queryFn: fetchFeed,
  });

  useFocusEffect(
    useCallback(() => {
      queryClient.invalidateQueries({ queryKey: ["feed"] });
    }, [queryClient])
  );

  if (isLoading) {
    return <ActivityIndicator style={{ marginTop: 50 }} />;
  }

  if (error) {
    console.log("Error loading feed:", error.message);
    return (
      <Text style={{ margin: 20, paddingTop: 60, color: "red" }}>
        Error loading feed: {error.message}
      </Text>
    );
  }

  return (
    <FlatList
      data={feed ?? []}
      keyExtractor={(item) => item.id.toString()}
      renderItem={({ item }) => <FeedCard item={item} />}
      contentContainerStyle={{ paddingTop: 60, paddingBottom: 100 }}
    />
  );
};

export default UserFeedScreen;

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    padding: 16,
    borderBottomWidth: 1,
    borderColor: "#ddd",
  },
  cover: {
    width: 80,
    height: 120,
    borderRadius: 4,
    marginRight: 16,
    backgroundColor: "#eee",
  },
  username: {
    fontWeight: "bold",
    marginBottom: 4,
    fontSize: 16,
  },
  content: {
    marginTop: 4,
    marginBottom: 4,
    fontSize: 14,
  },
  timestamp: {
    fontSize: 12,
    color: "gray",
    marginTop: 8,
  },
  buttonRow: {
    flexDirection: "row",
    marginTop: 12,
  },
});
