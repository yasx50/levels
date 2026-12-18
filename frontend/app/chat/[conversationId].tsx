import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Socket } from "socket.io-client";

import { AuthColors } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useAppBack } from "@/hooks/useAppBack";
import {
  connectToConversation,
  createClientMessageId,
  getConversation,
  getMessages,
  sendChatMessage,
  uploadChatImage,
  type ChatAttachment,
  type ChatImageInput,
} from "@/services/chat";

const MAX_IMAGES = 5;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

type SelectedImage = ChatImageInput & {
  localId: string;
  progress: number;
  state: "ready" | "uploading" | "uploaded" | "failed";
  attachmentId?: string;
};

function MessageImage({
  attachment,
  onPress,
  onRetry,
}: {
  attachment: ChatAttachment;
  onPress: () => void;
  onRetry: () => Promise<unknown> | void;
}) {
  const [failed, setFailed] = useState(false);
  const retry = async () => {
    await onRetry();
    setFailed(false);
  };

  if (failed) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={retry}
        style={styles.imageFailed}
      >
        <Ionicons name="refresh" size={20} color={AuthColors.primary} />
        <Text style={styles.imageFailedText}>Tap to reload image</Text>
      </Pressable>
    );
  }

  return (
    <Pressable accessibilityRole="button" onPress={onPress}>
      <Image
        source={{ uri: attachment.fileUrl }}
        contentFit="cover"
        onError={() => setFailed(true)}
        style={styles.messageImage}
      />
    </Pressable>
  );
}

export default function ConversationScreen() {
  const goBack = useAppBack("/(tabs)/chat");
  const { conversationId: conversationParam } = useLocalSearchParams<{
    conversationId: string | string[];
  }>();
  const conversationId = Array.isArray(conversationParam)
    ? conversationParam[0]
    : conversationParam;
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState("");
  const [selectedImages, setSelectedImages] = useState<SelectedImage[]>([]);
  const [sendError, setSendError] = useState<string | null>(null);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [isPicking, setIsPicking] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [typing, setTyping] = useState(false);
  const [presenceStatus, setPresenceStatus] = useState<
    "online" | "offline" | null
  >(null);
  const [participantAvatarFailed, setParticipantAvatarFailed] = useState(false);
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);
  const [olderLoadError, setOlderLoadError] = useState<string | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingStarted = useRef(false);
  const sendLock = useRef(false);
  const pendingMessage = useRef<{ fingerprint: string; id: string } | null>(
    null,
  );
  const messagesKey = useMemo(
    () => ["chat", "messages", conversationId] as const,
    [conversationId],
  );

  const conversation = useQuery({
    queryKey: ["chat", "conversation", conversationId],
    queryFn: () => getConversation(conversationId!),
    enabled: Boolean(conversationId),
  });
  const messages = useQuery({
    queryKey: messagesKey,
    queryFn: () => getMessages(conversationId!),
    enabled: Boolean(conversationId),
  });

  useEffect(() => {
    if (!conversationId) {
      return;
    }

    let active = true;
    let socket: Socket | undefined;
    void connectToConversation(
      conversationId,
      (message) => {
        if (!active || message.conversationId !== conversationId) {
          return;
        }
        queryClient.setQueryData(
          messagesKey,
          (current: Awaited<ReturnType<typeof getMessages>> | undefined) => {
            const existing = current ?? {
              messages: [],
              nextCursor: null,
              hasMore: false,
            };
            if (existing.messages.some((item) => item.id === message.id)) {
              return existing;
            }
            return { ...existing, messages: [...existing.messages, message] };
          },
        );
        setLiveError(null);
        if (message.senderId !== user?.id) {
          socketRef.current?.emit("message:read", {
            conversationId,
            messageIds: [message.id],
          });
        }
      },
      setLiveError,
    )
      .then((connectedSocket) => {
        if (!active) {
          connectedSocket.disconnect();
          return;
        }
        socket = connectedSocket;
        socketRef.current = connectedSocket;
        const participantId = conversation.data?.otherParticipant.id;
        if (participantId) {
          connectedSocket.emit("presence:query", { userIds: [participantId] });
        }
        connectedSocket.on("typing:update", (payload: {
          conversationId: string;
          userId: string;
          isTyping: boolean;
        }) => {
          if (
            payload.conversationId === conversationId &&
            payload.userId !== user?.id
          ) {
            setTyping(payload.isTyping);
          }
        });
        connectedSocket.on("presence:status", (payload: {
          users?: {
            userId: string;
            status: "online" | "offline";
          }[];
        }) => {
          const participantId = conversation.data?.otherParticipant.id;
          const status = payload.users?.find(
            (item) => item.userId === participantId,
          );
          if (status) setPresenceStatus(status.status);
        });
        connectedSocket.on("presence:online", (payload: {
          userId: string;
          status: "online" | "offline";
        }) => {
          if (payload.userId === conversation.data?.otherParticipant.id) {
            setPresenceStatus("online");
          }
        });
        connectedSocket.on("presence:offline", (payload: {
          userId: string;
          status: "online" | "offline";
        }) => {
          if (payload.userId === conversation.data?.otherParticipant.id) {
            setPresenceStatus("offline");
          }
        });
        connectedSocket.on("message:read:ack", (payload: {
          conversationId: string;
          messages?: { id: string; readAt: string }[];
        }) => {
          if (payload.conversationId !== conversationId) return;
          const readById = new Map(
            (payload.messages ?? []).map((message) => [message.id, message.readAt]),
          );
          queryClient.setQueryData(
            messagesKey,
            (current: Awaited<ReturnType<typeof getMessages>> | undefined) =>
              current
                ? {
                    ...current,
                    messages: current.messages.map((message) =>
                      readById.has(message.id)
                        ? { ...message, readAt: readById.get(message.id)! }
                        : message,
                    ),
                  }
                : current,
          );
        });
      })
      .catch(() => {
        if (active) {
          setLiveError(
            "Live chat is unavailable. You can still send messages.",
          );
        }
      });

    return () => {
      active = false;
      socketRef.current = null;
      socket?.emit("conversation:leave", { conversationId });
      socket?.disconnect();
    };
  }, [conversation.data?.otherParticipant.id, conversationId, messagesKey, queryClient, user?.id]);

  const handleDraftChange = (value: string) => {
    setDraft(value);
    if (!conversationId || !socketRef.current?.connected) return;

    if (value.trim()) {
      if (!typingStarted.current) {
        socketRef.current.emit("typing:start", { conversationId });
        typingStarted.current = true;
      }
      if (typingTimer.current) clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => {
        socketRef.current?.emit("typing:stop", { conversationId });
        typingStarted.current = false;
        typingTimer.current = null;
      }, 1800);
    } else if (typingStarted.current) {
      socketRef.current.emit("typing:stop", { conversationId });
      typingStarted.current = false;
      if (typingTimer.current) clearTimeout(typingTimer.current);
      typingTimer.current = null;
    }
  };

  const stopTyping = () => {
    if (conversationId && typingStarted.current && socketRef.current?.connected) {
      socketRef.current.emit("typing:stop", { conversationId });
    }
    typingStarted.current = false;
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = null;
  };

  const loadOlderMessages = async () => {
    if (!conversationId || isLoadingOlder || !messages.data?.hasMore) return;
    if (!messages.data.nextCursor) return;
    setIsLoadingOlder(true);
    setOlderLoadError(null);
    try {
      const page = await getMessages(conversationId, messages.data.nextCursor);
      queryClient.setQueryData(
        messagesKey,
        (current: Awaited<ReturnType<typeof getMessages>> | undefined) => {
          if (!current) return page;
          const existingIds = new Set(current.messages.map((message) => message.id));
          const older = page.messages.filter(
            (message) => !existingIds.has(message.id),
          );
          return {
            messages: [...older, ...current.messages],
            nextCursor: page.nextCursor,
            hasMore: page.hasMore,
          };
        },
      );
    } catch (error) {
      setOlderLoadError(
        error instanceof Error ? error.message : "Older messages could not be loaded.",
      );
    } finally {
      setIsLoadingOlder(false);
    }
  };

  const chooseImages = async () => {
    if (isSending || selectedImages.length >= MAX_IMAGES) {
      return;
    }
    setSendError(null);
    setIsPicking(true);
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setSendError("Allow photo library access to attach images.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: true,
        selectionLimit: MAX_IMAGES - selectedImages.length,
        quality: 1,
      });
      if (result.canceled) {
        return;
      }

      const accepted: SelectedImage[] = [];
      const errors: string[] = [];
      for (const asset of result.assets) {
        const mimeType = asset.mimeType?.toLowerCase();
        const size = asset.fileSize ?? asset.file?.size ?? 0;
        if (!mimeType || !ALLOWED_IMAGE_TYPES.includes(mimeType)) {
          errors.push("Choose JPEG, PNG, or WebP images.");
          continue;
        }
        if (size > MAX_IMAGE_SIZE) {
          errors.push("Each image must be 5 MB or smaller.");
          continue;
        }
        const extension = mimeType.split("/")[1] ?? "jpg";
        accepted.push({
          localId: createClientMessageId(),
          uri: asset.uri,
          name: asset.fileName || `image.${extension}`,
          mimeType,
          size,
          progress: 0,
          state: "ready",
          ...(asset.file ? { file: asset.file } : {}),
        });
      }

      const remaining = MAX_IMAGES - selectedImages.length;
      setSelectedImages((current) => [
        ...current,
        ...accepted.slice(0, remaining),
      ]);
      setSendError(
        errors.length > 0
          ? errors[0]!
          : accepted.length > remaining
            ? `You can attach up to ${MAX_IMAGES} images per message.`
            : null,
      );
    } catch {
      setSendError("Unable to open your photo library. Please try again.");
    } finally {
      setIsPicking(false);
    }
  };

  const updateSelectedImage = (
    localId: string,
    updates: Partial<SelectedImage>,
  ) => {
    setSelectedImages((current) =>
      current.map((image) =>
        image.localId === localId ? { ...image, ...updates } : image,
      ),
    );
  };

  const send = async () => {
    if (sendLock.current || !conversationId) {
      return;
    }
    stopTyping();
    const content = draft.trim();
    if (!content && selectedImages.length === 0) {
      return;
    }

    sendLock.current = true;
    setIsSending(true);
    setSendError(null);
    try {
      const attachmentIds: string[] = [];
      for (const image of selectedImages) {
        if (image.attachmentId) {
          attachmentIds.push(image.attachmentId);
          continue;
        }

        updateSelectedImage(image.localId, { state: "uploading", progress: 0 });
        try {
          const attachment = await uploadChatImage(
            conversationId,
            image,
            (progress) => updateSelectedImage(image.localId, { progress }),
          );
          attachmentIds.push(attachment.id);
          updateSelectedImage(image.localId, {
            attachmentId: attachment.id,
            state: "uploaded",
            progress: 100,
          });
        } catch (error) {
          updateSelectedImage(image.localId, { state: "failed" });
          setSendError(
            error instanceof Error
              ? `${image.name}: ${error.message}`
              : `Unable to upload ${image.name}.`,
          );
          return;
        }
      }

      const fingerprint = JSON.stringify({
        content,
        images: selectedImages.map((image) => image.localId),
      });
      if (pendingMessage.current?.fingerprint !== fingerprint) {
        pendingMessage.current = {
          fingerprint,
          id: createClientMessageId(),
        };
      }

      const result = await sendChatMessage({
        conversationId,
        clientMessageId: pendingMessage.current.id,
        ...(content ? { content } : {}),
        ...(attachmentIds.length > 0 ? { attachmentIds } : {}),
      });
      queryClient.setQueryData(
        messagesKey,
        (current: Awaited<ReturnType<typeof getMessages>> | undefined) => {
          const existing = current ?? {
            messages: [],
            nextCursor: null,
            hasMore: false,
          };
          if (existing.messages.some((item) => item.id === result.data.id)) {
            return existing;
          }
          return { ...existing, messages: [...existing.messages, result.data] };
        },
      );
      setDraft("");
      setSelectedImages([]);
      pendingMessage.current = null;
    } catch (error) {
      setSendError(
        error instanceof Error ? error.message : "Message could not be sent.",
      );
    } finally {
      sendLock.current = false;
      setIsSending(false);
    }
  };

  const title =
    conversation.data?.otherParticipant.name?.trim() || "Conversation";
  const participant = conversation.data?.otherParticipant;
  const messageRows = useMemo(
    () => messages.data?.messages ?? [],
    [messages.data?.messages],
  );

  useEffect(() => {
    if (!conversationId || !socketRef.current?.connected) return;
    const unreadIds = messageRows
      .filter((message) => message.senderId !== user?.id && !message.readAt)
      .map((message) => message.id);
    if (unreadIds.length === 0) return;
    socketRef.current.emit("message:read", {
      conversationId,
      messageIds: unreadIds,
    });
  }, [conversationId, messageRows, user?.id]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}
      >
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to conversations"
            onPress={goBack}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={23} color={AuthColors.text} />
          </Pressable>
          <View style={styles.headerAvatar}>
            {participant?.avatarUrl && !participantAvatarFailed ? (
              <Image
                source={{ uri: participant.avatarUrl }}
                style={styles.headerAvatarImage}
                onError={() => setParticipantAvatarFailed(true)}
              />
            ) : (
              <Text style={styles.headerAvatarInitial}>
                {title.charAt(0).toUpperCase()}
              </Text>
            )}
          </View>
          <View style={styles.headerCopy}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {title}
            </Text>
            <Text style={styles.headerSubtitle}>
              {presenceStatus === "online"
                ? "Online"
                : presenceStatus === "offline"
                  ? "Offline"
                  : participant?.role || participant?.field || "SEN chat"}
            </Text>
          </View>
        </View>

        {liveError ? <Text style={styles.liveWarning}>{liveError}</Text> : null}

        {messages.isPending ? (
          <View style={styles.centered}>
            <ActivityIndicator color={AuthColors.primary} />
            <Text style={styles.secondaryText}>Loading messages…</Text>
          </View>
        ) : messages.isError ? (
          <View style={styles.centered}>
            <Text style={styles.emptyTitle}>Messages couldn’t load</Text>
            <Text style={styles.secondaryText}>
              Check your connection, then try again.
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => void messages.refetch()}
              style={styles.retryButton}
            >
              <Text style={styles.retryButtonText}>Try again</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={messageRows}
            keyExtractor={(message) => message.id}
            onScroll={(event) => {
              if (event.nativeEvent.contentOffset.y < 80) {
                void loadOlderMessages();
              }
            }}
            scrollEventThrottle={400}
            ListHeaderComponent={
              isLoadingOlder ? (
                <View style={styles.loadingOlder}>
                  <ActivityIndicator color={AuthColors.primary} size="small" />
                </View>
              ) : olderLoadError ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void loadOlderMessages()}
                  style={styles.loadOlderRetry}
                >
                  <Text style={styles.loadOlderRetryText}>{olderLoadError} Retry</Text>
                </Pressable>
              ) : undefined
            }
            contentContainerStyle={
              messageRows.length === 0 ? styles.emptyMessages : styles.messages
            }
            ListEmptyComponent={
              <Text style={styles.secondaryText}>
                No messages yet. Send the first one.
              </Text>
            }
            renderItem={({ item }) => {
              const isOwnMessage = item.senderId === user?.id;
              return (
                <View
                  style={[
                    styles.messageRow,
                    isOwnMessage
                      ? styles.ownMessageRow
                      : styles.otherMessageRow,
                  ]}
                >
                  <View
                    style={[
                      styles.messageBubble,
                      isOwnMessage ? styles.ownBubble : styles.otherBubble,
                    ]}
                  >
                    {item.content ? (
                      <Text
                        style={[
                          styles.messageText,
                          isOwnMessage && styles.ownMessageText,
                        ]}
                      >
                        {item.content}
                      </Text>
                    ) : null}
                    {item.attachments.map((attachment) => (
                      <MessageImage
                        key={attachment.id}
                        attachment={attachment}
                        onPress={() => {
                          setPreviewFailed(false);
                          setPreviewUrl(attachment.fileUrl);
                        }}
                        onRetry={() => messages.refetch()}
                      />
                    ))}
                    <Text
                      style={[
                        styles.messageTime,
                        isOwnMessage && styles.ownMessageTime,
                      ]}
                    >
                      {new Date(item.sentAt).toLocaleTimeString([], {
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                      {isOwnMessage
                        ? item.readAt
                          ? " · Read"
                          : " · Sent"
                        : ""}
                    </Text>
                  </View>
                </View>
              );
            }}
          />
        )}

        {typing ? (
          <View style={styles.typingIndicator}>
            <Text style={styles.typingText}>{title} is typing…</Text>
          </View>
        ) : null}

        <View style={styles.composer}>
          {selectedImages.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.selectedImages}
            >
              {selectedImages.map((image) => (
                <View key={image.localId} style={styles.previewFrame}>
                  <Image
                    source={{ uri: image.uri }}
                    contentFit="cover"
                    style={styles.previewImage}
                  />
                  {image.state === "uploading" ? (
                    <View style={styles.progressOverlay}>
                      <Text style={styles.progressText}>{image.progress}%</Text>
                    </View>
                  ) : image.state === "failed" ? (
                    <View style={styles.progressOverlay}>
                      <Ionicons name="alert-circle" size={22} color="#FFFFFF" />
                      <Text style={styles.progressText}>Retry send</Text>
                    </View>
                  ) : null}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${image.name}`}
                    disabled={isSending}
                    onPress={() =>
                      setSelectedImages((current) =>
                        current.filter(
                          (entry) => entry.localId !== image.localId,
                        ),
                      )
                    }
                    style={styles.removeImage}
                  >
                    <Ionicons name="close" size={15} color="#FFFFFF" />
                  </Pressable>
                </View>
              ))}
            </ScrollView>
          ) : null}

          {sendError ? <Text style={styles.sendError}>{sendError}</Text> : null}

          <View style={styles.composerRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Attach images"
              disabled={
                isSending || isPicking || selectedImages.length >= MAX_IMAGES
              }
              onPress={() => void chooseImages()}
              style={styles.attachButton}
            >
              {isPicking ? (
                <ActivityIndicator color={AuthColors.primary} size="small" />
              ) : (
                <Ionicons
                  name="image-outline"
                  size={23}
                  color={AuthColors.primary}
                />
              )}
            </Pressable>
            <TextInput
              accessibilityLabel="Message"
              editable={!isSending}
              multiline
              onChangeText={handleDraftChange}
              placeholder="Write a message…"
              placeholderTextColor={AuthColors.muted}
              style={styles.messageInput}
              value={draft}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Send message"
              disabled={
                isSending ||
                (!draft.trim() && selectedImages.length === 0) ||
                messages.isPending ||
                messages.isError
              }
              onPress={() => void send()}
              style={[
                styles.sendButton,
                (isSending || (!draft.trim() && selectedImages.length === 0)) &&
                  styles.sendButtonDisabled,
              ]}
            >
              {isSending ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Ionicons name="send" size={18} color="#FFFFFF" />
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>

      <Modal
        animationType="fade"
        onRequestClose={() => setPreviewUrl(null)}
        transparent
        visible={Boolean(previewUrl)}
      >
        <View style={styles.imageModal}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close image preview"
            onPress={() => setPreviewUrl(null)}
            style={styles.closePreview}
          >
            <Ionicons name="close" size={28} color="#FFFFFF" />
          </Pressable>
          {previewUrl ? (
            <Image
              source={{ uri: previewUrl }}
              contentFit="contain"
              onError={() => setPreviewFailed(true)}
              style={styles.fullImage}
            />
          ) : null}
          {previewFailed ? (
            <Text style={styles.previewError}>
              Image could not be loaded. Close the preview and retry the image.
            </Text>
          ) : null}
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: AuthColors.background },
  keyboard: { flex: 1 },
  header: {
    height: 62,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: AuthColors.border,
  },
  backButton: { width: 38, height: 42, justifyContent: "center" },
  headerAvatar: {
    alignItems: "center",
    backgroundColor: AuthColors.iconBackground,
    borderRadius: 18,
    height: 36,
    justifyContent: "center",
    overflow: "hidden",
    width: 36,
  },
  headerAvatarImage: { height: "100%", width: "100%" },
  headerAvatarInitial: { color: AuthColors.primary, fontWeight: "800" },
  headerCopy: { marginLeft: 8, flex: 1 },
  headerTitle: { color: AuthColors.text, fontSize: 17, fontWeight: "700" },
  headerSubtitle: { color: AuthColors.secondary, fontSize: 12, marginTop: 2 },
  liveWarning: {
    backgroundColor: "#FFF1D8",
    color: "#76501A",
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 12,
  },
  typingIndicator: {
    paddingHorizontal: 16,
    paddingBottom: 5,
  },
  typingText: {
    color: AuthColors.secondary,
    fontSize: 11,
  },
  loadingOlder: {
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  loadOlderRetry: {
    alignSelf: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  loadOlderRetryText: {
    color: AuthColors.primary,
    fontSize: 11,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  secondaryText: {
    color: AuthColors.secondary,
    fontSize: 14,
    textAlign: "center",
    marginTop: 8,
  },
  emptyTitle: {
    color: AuthColors.text,
    fontSize: 17,
    fontWeight: "600",
    textAlign: "center",
  },
  retryButton: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: AuthColors.primary,
    marginTop: 18,
  },
  retryButtonText: { color: "#FFFFFF", fontWeight: "600" },
  messages: { paddingHorizontal: 14, paddingVertical: 16 },
  emptyMessages: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  messageRow: { width: "100%", marginBottom: 10, flexDirection: "row" },
  ownMessageRow: { justifyContent: "flex-end" },
  otherMessageRow: { justifyContent: "flex-start" },
  messageBubble: {
    maxWidth: "84%",
    minWidth: 48,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 7,
  },
  ownBubble: {
    backgroundColor: AuthColors.primary,
    borderBottomRightRadius: 5,
  },
  otherBubble: {
    backgroundColor: AuthColors.card,
    borderBottomLeftRadius: 5,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: AuthColors.border,
  },
  messageText: { color: AuthColors.text, fontSize: 15, lineHeight: 21 },
  ownMessageText: { color: "#FFFFFF" },
  messageImage: {
    width: 220,
    height: 180,
    borderRadius: 10,
    marginTop: 6,
    backgroundColor: AuthColors.iconBackground,
  },
  messageTime: {
    alignSelf: "flex-end",
    color: AuthColors.muted,
    fontSize: 10,
    marginTop: 5,
  },
  ownMessageTime: { color: "#F3D9CB" },
  imageFailed: {
    width: 220,
    height: 100,
    marginTop: 6,
    borderRadius: 10,
    backgroundColor: AuthColors.iconBackground,
    alignItems: "center",
    justifyContent: "center",
  },
  imageFailedText: { color: AuthColors.secondary, fontSize: 12, marginTop: 4 },
  composer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: AuthColors.border,
    backgroundColor: AuthColors.card,
    paddingTop: 8,
    paddingBottom: Platform.OS === "ios" ? 4 : 8,
  },
  selectedImages: { paddingHorizontal: 12, paddingVertical: 4, gap: 8 },
  previewFrame: { width: 74, height: 74, position: "relative" },
  previewImage: {
    width: 74,
    height: 74,
    borderRadius: 10,
    backgroundColor: AuthColors.iconBackground,
  },
  progressOverlay: {
    ...StyleSheet.absoluteFill,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#26252199",
  },
  progressText: { color: "#FFFFFF", fontSize: 11, marginTop: 2 },
  removeImage: {
    position: "absolute",
    top: -5,
    right: -5,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#262521",
  },
  sendError: {
    color: "#A12A24",
    fontSize: 12,
    paddingHorizontal: 14,
    paddingBottom: 7,
  },
  composerRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 10,
    gap: 8,
  },
  attachButton: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  messageInput: {
    flex: 1,
    maxHeight: 110,
    minHeight: 42,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: AuthColors.text,
    fontSize: 15,
    backgroundColor: AuthColors.background,
    borderRadius: 20,
  },
  sendButton: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: AuthColors.primary,
    borderRadius: 21,
  },
  sendButtonDisabled: { opacity: 0.5 },
  imageModal: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#000000",
  },
  fullImage: { width: "100%", height: "85%" },
  previewError: {
    position: "absolute",
    bottom: 30,
    color: "#FFFFFF",
    fontSize: 14,
    textAlign: "center",
    paddingHorizontal: 24,
  },
  closePreview: {
    position: "absolute",
    zIndex: 1,
    top: 54,
    right: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#26252199",
  },
});
