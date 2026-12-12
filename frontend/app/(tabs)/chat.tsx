import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AuthColors } from "@/constants/theme";
import { getConversations, type ChatConversation } from "@/services/chat";

function getPreview(conversation: ChatConversation) {
  return conversation.latestMessage?.trim() || "Open conversation";
}

export default function Chat() {
  const conversations = useQuery({
    queryKey: ["chat", "conversations"],
    queryFn: getConversations,
  });

  if (conversations.isPending) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator color={AuthColors.primary} />
        <Text style={styles.statusText}>Loading conversations…</Text>
      </SafeAreaView>
    );
  }

  if (conversations.isError) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.statusTitle}>Conversations couldn’t load</Text>
        <Text style={styles.statusText}>
          Check your connection, then try again.
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => void conversations.refetch()}
          style={styles.retryButton}
        >
          <Text style={styles.retryText}>Try again</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.title}>Messages</Text>
        <Text style={styles.subtitle}>Your SEN conversations</Text>
      </View>
      <FlatList
        contentContainerStyle={
          conversations.data.length === 0
            ? styles.emptyList
            : styles.conversationList
        }
        data={conversations.data}
        keyExtractor={(conversation) => conversation.id}
        refreshControl={
          <RefreshControl
            refreshing={conversations.isRefetching}
            onRefresh={() => void conversations.refetch()}
            tintColor={AuthColors.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons
              name="chatbubbles-outline"
              size={42}
              color={AuthColors.muted}
            />
            <Text style={styles.statusTitle}>No conversations yet</Text>
            <Text style={styles.statusText}>
              Conversations with your connections will appear here.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              router.push({
                pathname: "/chat/[conversationId]",
                params: { conversationId: item.id },
              })
            }
            style={({ pressed }) => [
              styles.conversationRow,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {item.otherParticipant.name?.charAt(0).toUpperCase() ?? "?"}
              </Text>
            </View>
            <View style={styles.conversationCopy}>
              <Text style={styles.participantName} numberOfLines={1}>
                {item.otherParticipant.name ?? "SEN member"}
              </Text>
              <Text style={styles.preview} numberOfLines={1}>
                {getPreview(item)}
              </Text>
            </View>
            {item.unreadCount > 0 ? (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadText}>
                  {item.unreadCount > 99 ? "99+" : item.unreadCount}
                </Text>
              </View>
            ) : (
              <Ionicons
                name="chevron-forward"
                size={18}
                color={AuthColors.muted}
              />
            )}
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: AuthColors.background },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: AuthColors.background,
    padding: 28,
  },
  header: { paddingHorizontal: 22, paddingTop: 16, paddingBottom: 12 },
  title: { color: AuthColors.text, fontSize: 28, fontWeight: "700" },
  subtitle: { color: AuthColors.secondary, fontSize: 14, marginTop: 4 },
  conversationList: { paddingHorizontal: 14, paddingBottom: 24 },
  emptyList: { flexGrow: 1, paddingHorizontal: 24, justifyContent: "center" },
  conversationRow: {
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: AuthColors.border,
  },
  pressed: { opacity: 0.65 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: AuthColors.iconBackground,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  avatarText: { color: AuthColors.primary, fontSize: 18, fontWeight: "700" },
  conversationCopy: { flex: 1, paddingRight: 12 },
  participantName: { color: AuthColors.text, fontSize: 16, fontWeight: "600" },
  preview: { color: AuthColors.secondary, fontSize: 13, marginTop: 4 },
  unreadBadge: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 11,
    backgroundColor: AuthColors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  unreadText: { color: "#FFFFFF", fontSize: 11, fontWeight: "700" },
  emptyState: { alignItems: "center", paddingHorizontal: 20 },
  statusTitle: {
    color: AuthColors.text,
    fontSize: 17,
    fontWeight: "600",
    textAlign: "center",
    marginTop: 12,
  },
  statusText: {
    color: AuthColors.secondary,
    fontSize: 14,
    textAlign: "center",
    marginTop: 8,
  },
  retryButton: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    backgroundColor: AuthColors.primary,
    borderRadius: 10,
    marginTop: 18,
  },
  retryText: { color: "#FFFFFF", fontWeight: "600" },
});
