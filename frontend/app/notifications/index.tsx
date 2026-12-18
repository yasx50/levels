import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthColors } from '@/constants/theme';
import { useAppBack } from '@/hooks/useAppBack';
import {
  getNotifications,
  type NotificationRecord,
} from '@/services/notifications';

const notificationKeys = {
  list: ['notifications'] as const,
};

function getNotificationText(type: NotificationRecord['type']) {
  switch (type) {
    case 'ACKNOWLEDGEMENT':
      return 'acknowledged one of your skills';
    case 'CONNECTION_REQUEST':
      return 'sent you a connection request';
    case 'CONNECTION_ACCEPTED':
      return 'accepted your connection request';
    case 'MESSAGE':
      return 'sent you a message';
    case 'LEVEL_UP':
      return 'reached a new level';
  }
}

function getInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || 'S'
  );
}

function NotificationCard({ notification }: { notification: NotificationRecord }) {
  const [avatarFailed, setAvatarFailed] = useState(false);
  const actor = notification.actor;

  return (
    <Pressable
      accessibilityRole={actor ? 'button' : undefined}
      disabled={!actor}
      style={styles.notificationCard}
      onPress={() => {
        if (actor) {
          router.push({
            pathname: '/users/[userId]',
            params: { userId: actor.id },
          });
        }
      }}
    >
      <View style={styles.avatar}>
        {actor?.avatarUrl && !avatarFailed ? (
          <Image
            source={{ uri: actor.avatarUrl }}
            style={styles.avatarImage}
            onError={() => setAvatarFailed(true)}
          />
        ) : (
          <Text style={styles.avatarInitials}>
            {getInitials(actor?.name ?? 'SEN')}
          </Text>
        )}
      </View>
      <View style={styles.notificationContent}>
        <Text style={styles.notificationText}>
          <Text style={styles.actorName}>{actor?.name ?? 'Skill Evolution Network'}</Text>
          {` ${getNotificationText(notification.type)}`}
        </Text>
        {actor?.role || actor?.field ? (
          <Text numberOfLines={1} style={styles.profileDetail}>
            {actor.role || actor.field}
          </Text>
        ) : null}
        {actor?.bio ? (
          <Text numberOfLines={2} style={styles.profileBio}>
            {actor.bio}
          </Text>
        ) : null}
        {actor?.location ? (
          <Text style={styles.profileDetail}>{actor.location}</Text>
        ) : null}
        <Text style={styles.timestamp}>
          {new Date(notification.createdAt).toLocaleString()}
        </Text>
      </View>
      {!notification.isRead ? <View style={styles.unreadDot} /> : null}
    </Pressable>
  );
}

export default function NotificationsScreen() {
  const goBack = useAppBack('/(tabs)/home');
  const notifications = useQuery({
    queryKey: notificationKeys.list,
    queryFn: getNotifications,
  });

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Go back"
          accessibilityRole="button"
          hitSlop={8}
          style={styles.backButton}
          onPress={goBack}
        >
          <Ionicons color={AuthColors.text} name="arrow-back" size={20} />
        </Pressable>
        <Text style={styles.title}>Notifications</Text>
      </View>
      {notifications.isPending ? (
        <View style={styles.centered}>
          <ActivityIndicator color={AuthColors.primary} />
          <Text style={styles.stateText}>Loading notifications...</Text>
          <View style={styles.skeletonCard} />
          <View style={styles.skeletonCard} />
        </View>
      ) : notifications.isError ? (
        <View style={styles.centered}>
          <Text style={styles.stateTitle}>Notifications couldn’t load</Text>
          <Text style={styles.stateText}>
            {notifications.error instanceof Error
              ? notifications.error.message
              : 'Please check your connection and try again.'}
          </Text>
          <Pressable
            accessibilityRole="button"
            style={styles.retryButton}
            onPress={() => void notifications.refetch()}
          >
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : notifications.data.length === 0 ? (
        <View style={styles.centered}>
          <Ionicons color={AuthColors.muted} name="notifications-outline" size={36} />
          <Text style={styles.stateTitle}>You’re all caught up</Text>
          <Text style={styles.stateText}>New activity will appear here.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {notifications.data.map((notification) => (
            <NotificationCard
              key={notification.id}
              notification={notification}
            />
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: AuthColors.background, flex: 1 },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  backButton: {
    alignItems: 'center',
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 20,
    borderWidth: 1,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  title: {
    color: AuthColors.text,
    fontSize: 18,
    fontWeight: '700',
    marginLeft: 12,
  },
  list: {
    alignSelf: 'center',
    maxWidth: 600,
    paddingBottom: 24,
    paddingHorizontal: 20,
    width: '100%',
  },
  notificationCard: {
    alignItems: 'flex-start',
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    marginBottom: 10,
    padding: 14,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: AuthColors.iconBackground,
    borderRadius: 22,
    height: 44,
    justifyContent: 'center',
    overflow: 'hidden',
    width: 44,
  },
  avatarImage: { height: '100%', width: '100%' },
  avatarInitials: {
    color: AuthColors.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  notificationContent: { flex: 1, paddingHorizontal: 11 },
  notificationText: {
    color: AuthColors.secondary,
    fontSize: 12,
    lineHeight: 18,
  },
  actorName: { color: AuthColors.text, fontWeight: '700' },
  profileDetail: { color: AuthColors.secondary, fontSize: 10, marginTop: 4 },
  profileBio: {
    color: AuthColors.secondary,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 5,
  },
  timestamp: { color: AuthColors.muted, fontSize: 9, marginTop: 7 },
  unreadDot: {
    backgroundColor: AuthColors.primary,
    borderRadius: 4,
    height: 8,
    marginTop: 5,
    width: 8,
  },
  centered: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  stateTitle: { color: AuthColors.text, fontSize: 16, fontWeight: '700' },
  stateText: {
    color: AuthColors.secondary,
    fontSize: 12,
    marginTop: 8,
    textAlign: 'center',
  },
  skeletonCard: {
    alignSelf: 'stretch',
    backgroundColor: AuthColors.card,
    borderRadius: 12,
    height: 82,
    marginTop: 12,
  },
  retryButton: {
    backgroundColor: AuthColors.primary,
    borderRadius: 9,
    marginTop: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  retryText: { color: AuthColors.card, fontSize: 11, fontWeight: '700' },
});
