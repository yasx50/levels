import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AuthColors } from '@/constants/theme';
import type { FeedItem } from '@/types/feed';

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

function relativeTime(value: string) {
  const elapsed = Math.max(0, Date.now() - new Date(value).getTime());
  const minutes = Math.floor(elapsed / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(value).toLocaleDateString();
}

function titleFor(item: FeedItem) {
  return String(item.content.title ?? item.content.skill ?? item.content.projectTitle ?? '');
}

export function FeedCard({ item }: { item: FeedItem }) {
  const contentTitle = titleFor(item);
  const description = item.content.description == null
    ? null
    : String(item.content.description);
  const skill = item.content.skill == null ? null : String(item.content.skill);
  const organization = item.content.organization == null
    ? null
    : String(item.content.organization);
  const fileUrl = item.content.fileUrl == null ? null : String(item.content.fileUrl);
  const isVerified = item.activityType === 'EVIDENCE_VERIFIED';

  const openSource = () => {
    if (item.sourceType === 'EVIDENCE') {
      router.push({
        pathname: '/evidence/[evidenceId]',
        params: { evidenceId: item.sourceId },
      });
    } else if (item.sourceType === 'USER_SKILL') {
      router.push({
        pathname: '/skills/[skillId]',
        params: { skillId: item.sourceId, userId: item.actor.id },
      });
    } else {
      router.push({
        pathname: '/users/[userId]',
        params: { userId: item.actor.id },
      });
    }
  };

  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        style={styles.header}
        onPress={() =>
          router.push({
            pathname: '/users/[userId]',
            params: { userId: item.actor.id },
          })
        }
      >
        <View style={styles.avatar}>
          {item.actor.avatarUrl ? (
            <Image
              source={{ uri: item.actor.avatarUrl }}
              style={{ height: '100%', width: '100%' }}
            />
          ) : (
            <Text style={styles.initials}>{initials(item.actor.name)}</Text>
          )}
        </View>
        <View style={styles.identity}>
          <View style={styles.nameRow}>
            <Text numberOfLines={1} style={styles.name}>{item.actor.name}</Text>
            <View style={styles.levelBadge}>
              <Text style={styles.levelText}>L{item.actor.levelNumber}</Text>
            </View>
          </View>
          <Text numberOfLines={1} style={styles.context}>
            {item.connectedWithViewer
              ? 'Connected with you'
              : item.mutualConnections > 0
                ? `${item.mutualConnections} mutual connections`
                : item.mutualSkills > 0
                  ? `${item.mutualSkills} mutual skills`
                  : item.actor.levelName ?? 'SEN member'}
          </Text>
        </View>
        <Text style={styles.time}>{relativeTime(item.createdAt)}</Text>
      </Pressable>

      <Text style={styles.actionText}>{item.actionText}</Text>

      {(contentTitle || description || skill || organization || fileUrl) ? (
        <Pressable
          accessibilityRole="button"
          style={styles.content}
          onPress={openSource}
        >
          {fileUrl ? (
            <Image
              source={{ uri: fileUrl }}
              style={{ height: 150, width: '100%' }}
              contentFit="cover"
              transition={120}
            />
          ) : null}
          {isVerified ? (
            <View style={styles.verifiedRow}>
              <Ionicons color="#397C65" name="checkmark-circle" size={17} />
              <Text style={styles.verifiedText}>Verified evidence</Text>
            </View>
          ) : null}
          {contentTitle ? <Text style={styles.contentTitle}>{contentTitle}</Text> : null}
          {organization ? (
            <Text style={styles.organization}>{organization}</Text>
          ) : null}
          {description ? (
            <Text numberOfLines={3} style={styles.description}>{description}</Text>
          ) : null}
          {skill ? (
            <View style={styles.skillChip}>
              <Text style={styles.skillText}>{skill}</Text>
            </View>
          ) : null}
        </Pressable>
      ) : null}

      {item.sourceType === 'EVIDENCE' ? (
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            style={styles.actionButton}
            onPress={openSource}
          >
            <Ionicons color={AuthColors.primary} name="open-outline" size={16} />
            <Text style={styles.actionLabel}>View</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
    padding: 14,
  },
  header: { alignItems: 'center', flexDirection: 'row' },
  avatar: {
    alignItems: 'center',
    backgroundColor: AuthColors.iconBackground,
    borderRadius: 20,
    height: 40,
    justifyContent: 'center',
    overflow: 'hidden',
    width: 40,
  },
  avatarImage: { height: '100%', width: '100%' },
  initials: { color: AuthColors.primary, fontSize: 12, fontWeight: '800' },
  identity: { flex: 1, marginHorizontal: 10 },
  nameRow: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  name: { color: AuthColors.text, flexShrink: 1, fontSize: 14, fontWeight: '700' },
  levelBadge: {
    backgroundColor: AuthColors.iconBackground,
    borderRadius: 7,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  levelText: { color: AuthColors.primary, fontSize: 9, fontWeight: '800' },
  context: { color: AuthColors.secondary, fontSize: 11, marginTop: 2 },
  time: { color: AuthColors.muted, fontSize: 10 },
  actionText: { color: AuthColors.text, fontSize: 13, marginTop: 10 },
  content: {
    borderColor: AuthColors.border,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 10,
    overflow: 'hidden',
  },
  preview: { height: 150, width: '100%' },
  verifiedRow: { alignItems: 'center', flexDirection: 'row', gap: 5, padding: 10, paddingBottom: 0 },
  verifiedText: { color: '#397C65', fontSize: 11, fontWeight: '700' },
  contentTitle: {
    color: AuthColors.text,
    fontSize: 14,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingTop: 10,
  },
  organization: { color: AuthColors.secondary, fontSize: 11, paddingHorizontal: 10, paddingTop: 3 },
  description: { color: AuthColors.secondary, fontSize: 12, lineHeight: 17, paddingHorizontal: 10, paddingTop: 6 },
  skillChip: {
    alignSelf: 'flex-start',
    backgroundColor: AuthColors.iconBackground,
    borderRadius: 8,
    margin: 10,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  skillText: { color: AuthColors.primary, fontSize: 11, fontWeight: '700' },
  actions: { borderTopColor: AuthColors.border, borderTopWidth: 1, marginTop: 10, paddingTop: 8 },
  actionButton: { alignItems: 'center', alignSelf: 'flex-start', flexDirection: 'row', gap: 5, paddingVertical: 3 },
  actionLabel: { color: AuthColors.primary, fontSize: 12, fontWeight: '700' },
});
