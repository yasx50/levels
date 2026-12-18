import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AuthColors } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import {
  connectToConversation,
  getConversations,
  type ChatConversation,
  type ChatMessage,
} from "@/services/chat";

type Filter = "all" | "unread" | "mentions";

function getPreview(conversation: ChatConversation) {
  if (conversation.latestMessage?.trim()) {
    return conversation.latestMessage.trim();
  }
  return "Open conversation";
}

function getRelativeTime(timestamp: string | null) {
  if (!timestamp) {
    return "";
  }
  const elapsed = Date.now() - new Date(timestamp).getTime();
  const minutes = Math.max(0, Math.floor(elapsed / 60000));
  if (minutes < 1) return "Now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(timestamp).toLocaleDateString([], {
    month: "short",
    day: "numeric",
  });
}

export default function Chat() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [presence, setPresence] = useState<Record<string, "online" | "offline">>(
    {},
  );
  const [failedAvatars, setFailedAvatars] = useState<Record<string, boolean>>(
    {},
  );

  const conversations = useQuery({
    queryKey: ["chat", "conversations", user?.id],
    queryFn: getConversations,
  });

  useEffect(() => {
    if (!conversations.data || conversations.data.length === 0) {
      return;
    }

    let active = true;
    const sockets: Awaited<ReturnType<typeof connectToConversation>>[] = [];
    conversations.data.forEach((conversation) => {
      void connectToConversation(
        conversation.id,
        (message: ChatMessage) => {
          if (!active) return;
          queryClient.setQueryData(
            ["chat", "conversations", user?.id],
            (current: ChatConversation[] | undefined) =>
              current?.map((item) =>
                item.id === message.conversationId
                  ? {
                      ...item,
                      latestMessage:
                        message.content?.trim() ||
                        (message.attachments.length > 0
                          ? message.attachments.length === 1
                            ? "Photo"
                            : `${message.attachments.length} photos`
                          : "Open conversation"),
                      latestMessageTimestamp: message.sentAt,
                      unreadCount:
                        message.senderId === user?.id
                          ? item.unreadCount
                          : item.unreadCount + 1,
                    }
                  : item,
              ) ?? current,
          );
        },
        () => undefined,
      ).then((socket) => {
        if (!active) {
          socket.disconnect();
          return;
        }
        sockets.push(socket);
        socket.on("presence:status", (payload: { users?: { userId: string; status: "online" | "offline" }[] }) => {
          if (!active) return;
          setPresence((current) => {
            const next = { ...current };
            payload.users?.forEach((item) => {
              next[item.userId] = item.status;
            });
            return next;
          });
        });
        socket.on("presence:online", (payload: { userId: string }) =>
          setPresence((current) => ({ ...current, [payload.userId]: "online" })),
        );
        socket.on("presence:offline", (payload: { userId: string }) =>
          setPresence((current) => ({ ...current, [payload.userId]: "offline" })),
        );
        socket.on("connect", () => {
          const userIds = conversations.data!
            .map((item) => item.otherParticipant.id)
            .filter((id, index, ids) => ids.indexOf(id) === index);
          socket.emit("presence:query", { userIds });
        });
      });
    });

    return () => {
      active = false;
      sockets.forEach((socket) => {
        socket.disconnect();
      });
    };
  }, [conversations.data, queryClient, user?.id]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (conversations.data ?? [])
      .filter((conversation) => {
        if (filter === "unread" && conversation.unreadCount === 0) {
          return false;
        }
        if (filter === "mentions") {
          return false;
        }
        if (!query) return true;
        return (
          conversation.otherParticipant.name?.toLowerCase().includes(query) ||
          conversation.latestMessage?.toLowerCase().includes(query)
        );
      })
      .sort((left, right) => {
        const leftTime = new Date(
          left.latestMessageTimestamp ?? left.createdAt,
        ).getTime();
        const rightTime = new Date(
          right.latestMessageTimestamp ?? right.createdAt,
        ).getTime();
        return rightTime - leftTime;
      });
  }, [conversations.data, filter, search]);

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
        <Text style={styles.statusText}>Check your connection, then try again.</Text>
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
    <SafeAreaView edges={["top", "left", "right"]} style={styles.safeArea}>
      <View style={styles.appHeader}>
        <Text style={styles.brand}>SEN</Text>
        <View style={styles.headerActions}>
          <Pressable accessibilityRole="button" accessibilityLabel="Notifications" style={styles.iconButton} onPress={() => router.push("/notifications")}>
            <Ionicons name="notifications-outline" size={21} color={AuthColors.text} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Open profile" style={styles.profileAvatar} onPress={() => router.push("/(tabs)/profile")}>
            {user?.image ? (
              <Image source={{ uri: user.image }} style={styles.profileImage} />
            ) : (
              <Text style={styles.profileInitial}>{user?.name?.charAt(0).toUpperCase() ?? "S"}</Text>
            )}
          </Pressable>
        </View>
      </View>

      <View style={styles.intro}>
        <Text style={styles.title}>Chat</Text>
        <Text style={styles.subtitle}>Conversations that turn acknowledgement into momentum.</Text>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={AuthColors.muted} />
        <TextInput
          accessibilityLabel="Search conversations"
          placeholder="Search conversations"
          placeholderTextColor={AuthColors.muted}
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          clearButtonMode="while-editing"
        />
        {search.length > 0 ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setSearch("")}>
            <Ionicons name="close-circle" size={18} color={AuthColors.muted} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.filters}>
        {(["all", "unread", "mentions"] as Filter[]).map((item) => (
          <Pressable
            accessibilityRole="button"
            disabled={item === "mentions"}
            key={item}
            onPress={() => setFilter(item)}
            style={[styles.filterButton, filter === item && styles.filterActive, item === "mentions" && styles.filterDisabled]}
          >
            <Text style={[styles.filterText, filter === item && styles.filterTextActive]}>
              {item.charAt(0).toUpperCase() + item.slice(1)}
            </Text>
          </Pressable>
        ))}
      </View>

      <FlatList
        contentContainerStyle={filtered.length === 0 ? styles.emptyList : styles.conversationList}
        data={filtered}
        keyExtractor={(conversation) => conversation.id}
        refreshControl={<RefreshControl refreshing={conversations.isRefetching} onRefresh={() => void conversations.refetch()} tintColor={AuthColors.primary} />}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name={search ? "search-outline" : "chatbubbles-outline"} size={42} color={AuthColors.muted} />
            <Text style={styles.statusTitle}>{search ? "No conversations found" : filter === "unread" ? "No unread conversations" : "No conversations yet"}</Text>
            <Text style={styles.statusText}>{search ? "Try another participant name or message." : "Conversations with your connections will appear here."}</Text>
          </View>
        }
        renderItem={({ item }) => {
          const participant = item.otherParticipant;
          const status = presence[participant.id];
          return (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push({ pathname: "/chat/[conversationId]", params: { conversationId: item.id } })}
              style={({ pressed }) => [styles.conversationRow, pressed && styles.pressed]}
            >
              <View style={styles.avatarWrap}>
                <View style={styles.avatar}>
                  {participant.avatarUrl && !failedAvatars[participant.id] ? (
                    <Image
                      source={{ uri: participant.avatarUrl }}
                      style={styles.avatarImage}
                      onError={() =>
                        setFailedAvatars((current) => ({
                          ...current,
                          [participant.id]: true,
                        }))
                      }
                    />
                  ) : (
                    <Text style={styles.avatarText}>{participant.name?.charAt(0).toUpperCase() ?? "?"}</Text>
                  )}
                </View>
                {status ? <View style={[styles.presenceDot, status === "offline" && styles.presenceOffline]} /> : null}
              </View>
              <View style={styles.conversationCopy}>
                <View style={styles.nameRow}>
                  <Text style={styles.participantName} numberOfLines={1}>{participant.name ?? "SEN member"}</Text>
                  <Text style={styles.timestamp}>{getRelativeTime(item.latestMessageTimestamp)}</Text>
                </View>
                {participant.role || participant.field ? (
                  <Text numberOfLines={1} style={styles.participantRole}>
                    {participant.role || participant.field}
                  </Text>
                ) : null}
                <Text style={[styles.preview, item.unreadCount > 0 && styles.previewUnread]} numberOfLines={1}>{getPreview(item)}</Text>
              </View>
              {item.unreadCount > 0 ? (
                <View style={styles.unreadBadge}><Text style={styles.unreadText}>{item.unreadCount > 99 ? "99+" : item.unreadCount}</Text></View>
              ) : (
                <Ionicons name="chevron-forward" size={18} color={AuthColors.muted} />
              )}
            </Pressable>
          );
        }}
        ListFooterComponent={
          <Pressable accessibilityRole="button" style={styles.startCard} onPress={() => router.push("/(tabs)/connections")}>
            <View style={styles.startIcon}><Ionicons name="people-outline" size={20} color={AuthColors.primary} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.startTitle}>Start a conversation</Text>
              <Text style={styles.startText}>Choose an eligible connection</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={AuthColors.muted} />
          </Pressable>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: AuthColors.background },
  centered: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: AuthColors.background, padding: 28 },
  appHeader: { height: 54, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20 },
  brand: { color: AuthColors.primary, fontSize: 20, fontWeight: "900", letterSpacing: 1.5 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  iconButton: { width: 38, height: 38, alignItems: "center", justifyContent: "center" },
  profileAvatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: AuthColors.iconBackground, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  profileImage: { width: "100%", height: "100%" },
  profileInitial: { color: AuthColors.primary, fontWeight: "800" },
  intro: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 14 },
  title: { color: AuthColors.text, fontSize: 29, fontWeight: "800" },
  subtitle: { color: AuthColors.secondary, fontSize: 13, lineHeight: 18, marginTop: 4, maxWidth: 330 },
  searchWrap: { marginHorizontal: 20, height: 44, borderRadius: 22, backgroundColor: AuthColors.card, borderWidth: 1, borderColor: AuthColors.border, flexDirection: "row", alignItems: "center", paddingHorizontal: 14, gap: 8 },
  searchInput: { flex: 1, height: "100%", color: AuthColors.text, fontSize: 14 },
  filters: { flexDirection: "row", marginHorizontal: 20, marginTop: 10, marginBottom: 6, gap: 6 },
  filterButton: { height: 32, minWidth: 68, borderRadius: 16, alignItems: "center", justifyContent: "center", paddingHorizontal: 14 },
  filterActive: { backgroundColor: "#EEE9DD" },
  filterDisabled: { opacity: 0.45 },
  filterText: { color: AuthColors.secondary, fontSize: 12, fontWeight: "700" },
  filterTextActive: { color: AuthColors.text },
  conversationList: { paddingHorizontal: 14, paddingBottom: 20 },
  emptyList: { flexGrow: 1, paddingHorizontal: 24, justifyContent: "center" },
  conversationRow: { minHeight: 78, flexDirection: "row", alignItems: "center", paddingHorizontal: 8, borderRadius: 14, marginBottom: 2 },
  pressed: { backgroundColor: AuthColors.card },
  avatarWrap: { width: 50, height: 50, marginRight: 11 },
  avatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: AuthColors.iconBackground, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  avatarImage: { width: "100%", height: "100%" },
  avatarText: { color: AuthColors.primary, fontSize: 17, fontWeight: "800" },
  presenceDot: { position: "absolute", right: 1, bottom: 1, width: 10, height: 10, borderRadius: 5, backgroundColor: "#4E9B67", borderWidth: 2, borderColor: AuthColors.background },
  presenceOffline: { backgroundColor: AuthColors.muted },
  conversationCopy: { flex: 1, paddingRight: 8 },
  nameRow: { flexDirection: "row", alignItems: "center" },
  participantName: { color: AuthColors.text, fontSize: 15, fontWeight: "700", flex: 1 },
  participantRole: { color: AuthColors.muted, fontSize: 10, marginTop: 2 },
  timestamp: { color: AuthColors.muted, fontSize: 10, marginLeft: 8 },
  preview: { color: AuthColors.secondary, fontSize: 12, marginTop: 5 },
  previewUnread: { color: AuthColors.text, fontWeight: "600" },
  unreadBadge: { minWidth: 22, height: 22, paddingHorizontal: 6, borderRadius: 11, backgroundColor: AuthColors.primary, alignItems: "center", justifyContent: "center" },
  unreadText: { color: "#FFFFFF", fontSize: 10, fontWeight: "800" },
  emptyState: { alignItems: "center", paddingHorizontal: 20 },
  statusTitle: { color: AuthColors.text, fontSize: 17, fontWeight: "700", textAlign: "center", marginTop: 12 },
  statusText: { color: AuthColors.secondary, fontSize: 13, textAlign: "center", marginTop: 8 },
  retryButton: { paddingHorizontal: 18, paddingVertical: 10, backgroundColor: AuthColors.primary, borderRadius: 10, marginTop: 18 },
  retryText: { color: "#FFFFFF", fontWeight: "700" },
  startCard: { minHeight: 72, marginHorizontal: 6, marginTop: 10, borderRadius: 14, borderWidth: 1, borderColor: AuthColors.border, backgroundColor: AuthColors.card, flexDirection: "row", alignItems: "center", paddingHorizontal: 12 },
  startIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: AuthColors.iconBackground, alignItems: "center", justifyContent: "center", marginRight: 10 },
  startTitle: { color: AuthColors.text, fontSize: 13, fontWeight: "700" },
  startText: { color: AuthColors.secondary, fontSize: 11, marginTop: 3 },
});
