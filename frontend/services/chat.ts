import { io, type Socket } from "socket.io-client";

import { API_BASE_URL } from "@/constants/api";
import { ApiError, requestApi } from "@/services/api";
import {
  getAuthToken,
  clearAuthToken,
  notifyUnauthorized,
} from "@/services/auth";

export type ChatAttachment = {
  id: string;
  fileUrl: string;
  fileType: string | null;
  fileName: string | null;
  fileSize: number | null;
  createdAt: string;
};

export type ChatMessage = {
  id: string;
  conversationId: string;
  senderId: string;
  content: string | null;
  sharedProfileId: string | null;
  sentAt: string;
  readAt: string | null;
  sender: { id: string; name: string; avatarUrl: string | null };
  sharedProfile: {
    id: string;
    name: string;
    avatarUrl: string | null;
    role: string | null;
  } | null;
  attachments: ChatAttachment[];
};

export type ChatConversation = {
  id: string;
  otherParticipant: {
    id: string;
    name: string | null;
    avatarUrl: string | null;
    role: string | null;
    field: string | null;
    bio: string | null;
    location: string | null;
    availability: string | null;
    level: { number: number; name: string } | null;
  };
  createdAt: string;
  latestMessage: string | null;
  latestMessageTimestamp: string | null;
  unreadCount: number;
};

export type ChatImageInput = {
  uri: string;
  name: string;
  mimeType: string;
  size: number;
  file?: Blob;
};

export async function getConversations() {
  const response = await requestApi<{ data: ChatConversation[] }>(
    "/api/conversations",
  );
  return response.data;
}

export async function createConversation(recipientId: string) {
  const response = await requestApi<{ data: ChatConversation }>(
    "/api/conversations",
    {
      method: "POST",
      body: { recipientId },
    },
  );
  return response.data;
}

export async function getConversation(conversationId: string) {
  const response = await requestApi<{
    data: Pick<ChatConversation, "id" | "otherParticipant" | "createdAt">;
  }>(`/api/conversations/${encodeURIComponent(conversationId)}`);
  return response.data;
}

export function getMessages(conversationId: string, cursor?: string) {
  const params = new URLSearchParams({ limit: "20" });
  if (cursor) {
    params.set("cursor", cursor);
  }
  return requestApi<{
    messages: ChatMessage[];
    nextCursor: string | null;
    hasMore: boolean;
  }>(
    `/api/conversations/${encodeURIComponent(conversationId)}/messages?${params.toString()}`,
  );
}

export function sendChatMessage(input: {
  conversationId: string;
  content?: string;
  attachmentIds?: string[];
  clientMessageId: string;
}) {
  const { conversationId, ...body } = input;
  return requestApi<{ data: ChatMessage }>(
    `/api/conversations/${encodeURIComponent(conversationId)}/messages`,
    {
      method: "POST",
      body,
    },
  );
}

async function getUploadBlob(image: ChatImageInput) {
  if (image.file) {
    return image.file;
  }
  const response = await fetch(image.uri);
  if (!response.ok) {
    throw new Error("The selected image could not be read.");
  }
  return response.blob();
}

export async function uploadChatImage(
  conversationId: string,
  image: ChatImageInput,
  onProgress: (progress: number) => void,
) {
  const [blob, token] = await Promise.all([
    getUploadBlob(image),
    getAuthToken(),
  ]);
  const formData = new FormData();
  formData.append("files", blob, image.name);

  return new Promise<ChatAttachment>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open(
      "POST",
      `${API_BASE_URL}/api/conversations/${encodeURIComponent(conversationId)}/attachments`,
    );
    request.responseType = "json";
    request.timeout = 120_000;
    request.setRequestHeader("Accept", "application/json");
    if (token) {
      request.setRequestHeader("Authorization", `Bearer ${token}`);
    }

    request.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(
          Math.min(100, Math.round((event.loaded / event.total) * 100)),
        );
      }
    };
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) {
        const body = request.response as {
          attachments?: ChatAttachment[];
        } | null;
        const attachment = body?.attachments?.[0];
        if (attachment) {
          onProgress(100);
          resolve(attachment);
          return;
        }
        reject(new Error("The server did not return the uploaded image."));
        return;
      }

      if (request.status === 401) {
        void clearAuthToken();
        notifyUnauthorized();
        reject(
          new ApiError(
            "Your session has expired. Please sign in again.",
            request.status,
          ),
        );
        return;
      }

      const body = request.response as { message?: unknown } | null;
      const message =
        typeof body?.message === "string"
          ? body.message
          : Array.isArray(body?.message)
            ? body.message
                .filter((item): item is string => typeof item === "string")
                .join(" ")
            : `Image upload failed (${request.status}).`;
      reject(new ApiError(message, request.status));
    };
    request.onerror = () =>
      reject(new Error("Unable to connect to the server."));
    request.ontimeout = () => reject(new Error("Image upload timed out."));
    request.onabort = () => reject(new Error("Image upload was cancelled."));
    request.send(formData);
  });
}

export async function connectToConversation(
  conversationId: string,
  onMessage: (message: ChatMessage) => void,
  onError: (message: string) => void,
) {
  const token = await getAuthToken();
  const socket: Socket = io(API_BASE_URL, {
    transports: ["websocket", "polling"],
    withCredentials: true,
    ...(token ? { auth: { token } } : {}),
  });

  socket.on("connect", () => {
    onError("");
    socket.emit("conversation:join", {
      conversationId,
    });
  });
  socket.on("message:new", onMessage);
  socket.on("message:error", (error: { message?: unknown }) => {
    onError(
      typeof error?.message === "string"
        ? error.message
        : "A chat update could not be received.",
    );
  });
  socket.on("connect_error", () => {
    onError("Live chat is reconnecting. Your messages can still be refreshed.");
  });
  return socket;
}

export function createClientMessageId() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(
    /[xy]/g,
    (character) => {
      const random = Math.floor(Math.random() * 16);
      const value = character === "x" ? random : (random & 0x3) | 0x8;
      return value.toString(16);
    },
  );
}
