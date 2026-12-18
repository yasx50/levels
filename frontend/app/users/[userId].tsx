import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getLevelTheme } from '@/constants/levelThemes';
import { AuthColors } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { usePublicProfile } from '@/hooks/useProfile';
import { useSendConnectionRequest } from '@/hooks/useDiscover';
import { useAppBack } from '@/hooks/useAppBack';
import { ApiError } from '@/services/api';
import { createConversation } from '@/services/chat';

export default function UserProfile() {
  const goBack = useAppBack('/(tabs)/discover');
  const { user } = useAuth();
  const { userId: param } = useLocalSearchParams<{ userId: string | string[] }>();
  const userId = Array.isArray(param) ? param[0] : param ?? '';
  const profileQuery = usePublicProfile(userId);
  const connectionRequest = useSendConnectionRequest();
  const profile = profileQuery.data;

  useEffect(() => {
    if (user?.id && userId && user.id === userId) {
      router.replace('/(tabs)/profile');
    }
  }, [user?.id, userId]);

  if (!userId) {
    return (
      <StateScreen
        title="Profile unavailable"
        description="No profile identifier was provided."
        onBack
      />
    );
  }

  const theme = getLevelTheme(profile?.level.number);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.safe, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={profileQuery.isRefetching}
            tintColor={theme.accent}
            onRefresh={() => void profileQuery.refetch()}
          />
        }
      >
        <View style={styles.topBar}>
          <Pressable accessibilityLabel="Go back" accessibilityRole="button" style={styles.backButton} onPress={goBack}>
            <Ionicons color={AuthColors.text} name="arrow-back" size={20} />
          </Pressable>
          <Text style={styles.topBarTitle}>Public profile</Text>
        </View>

        {profileQuery.isPending ? (
          <View style={[styles.profileCard, { borderColor: theme.accentSoft }]}>
            <ActivityIndicator color={theme.accent} />
            <View style={styles.skeletonWide} />
            <View style={styles.skeletonLine} />
            <View style={styles.skeletonLineShort} />
          </View>
        ) : profileQuery.error ? (
          <ErrorState
            error={profileQuery.error}
            onRetry={() => void profileQuery.refetch()}
          />
        ) : profile ? (
          <>
            <View style={[styles.hero, { backgroundColor: theme.surface, borderColor: theme.accentSoft }]}>
              <View style={[styles.motif, { backgroundColor: theme.accentSoft }]}>
                <Ionicons color={theme.accent} name={theme.motif === 'mars' ? 'planet-outline' : theme.motif === 'space' ? 'rocket-outline' : 'leaf-outline'} size={30} />
              </View>
              <View style={[styles.avatarFrame, { borderColor: theme.frame }]}>
                <ProfileAvatar
                  avatarUrl={profile.avatarUrl}
                  name={profile.name}
                  accent={theme.accent}
                />
              </View>
              <Text style={styles.name}>{profile.name}</Text>
              {profile.designation ? <Text style={[styles.designation, { color: theme.accent }]}>{profile.designation}</Text> : null}
              {profile.location ? (
                <View style={styles.locationRow}>
                  <Ionicons color={AuthColors.muted} name="location-outline" size={13} />
                  <Text style={styles.location}>{profile.location}</Text>
                </View>
              ) : null}
              {profile.availability ? <Text style={styles.availability}>{profile.availability}</Text> : null}

              <View style={[styles.levelCard, { backgroundColor: theme.accentSoft, borderColor: theme.frame }]}>
                <View>
                  <Text style={[styles.levelEra, { color: theme.accent }]}>{theme.label}</Text>
                  <Text style={styles.levelTitle}>Level {profile.level.number} — {profile.level.name}</Text>
                </View>
                <View style={[styles.levelBadge, { backgroundColor: theme.accent }]}>
                  <Text style={styles.levelNumber}>{profile.level.number}</Text>
                </View>
              </View>

              <ConnectionAction
                status={profile.connection.status}
                recipientId={profile.id}
                accent={theme.accent}
                loading={connectionRequest.isPending}
                onConnect={() => {
                  if (profile.connection.status === 'none') {
                    void connectionRequest.mutateAsync(profile.id);
                  }
                }}
              />
            </View>

            {profile.bio ? (
              <Section title="About" icon="reader-outline" accent={theme.accent}>
                <Text style={styles.body}>{profile.bio}</Text>
              </Section>
            ) : null}

            <View style={styles.statsRow}>
              <Stat value={profile.stats.level} label="SEN level" accent={theme.accent} />
              <Stat value={profile.stats.skills} label="Skills" accent={theme.accent} />
              <Stat value={profile.stats.acknowledgements} label="Acknowledgements" accent={theme.accent} />
              <Stat value={profile.stats.evidence} label="Evidence" accent={theme.accent} />
            </View>

            {profile.skills.length ? (
              <Section title="Skills" icon="ribbon-outline" accent={theme.accent}>
                {profile.skills.map((item) => (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    style={[styles.skillRow, { borderColor: theme.accentSoft }]}
                    onPress={() => router.push({
                      pathname: '/skills/[skillId]',
                      params: { skillId: item.skill.id, userId: profile.id },
                    })}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle}>{item.skill.name}</Text>
                      {item.yearsExperience !== null ? <Text style={styles.itemMeta}>{item.yearsExperience} years experience</Text> : null}
                    </View>
                    <Text style={[styles.count, { color: theme.accent }]}>{item.acknowledgementCount} ack.</Text>
                    <Ionicons color={theme.accent} name="chevron-forward" size={15} />
                  </Pressable>
                ))}
              </Section>
            ) : null}

            {profile.evidence.length ? (
              <Section title="Evidence" icon="document-text-outline" accent={theme.accent}>
                {profile.evidence.map((item) => (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    style={[styles.evidenceItem, { borderColor: theme.accentSoft }]}
                    onPress={() => router.push({
                      pathname: '/evidence/[evidenceId]',
                      params: { evidenceId: item.id },
                    })}
                  >
                    <Text style={styles.itemTitle}>{item.title}</Text>
                    {item.organization ? <Text style={styles.itemMeta}>{item.organization}</Text> : null}
                    {item.description ? <Text numberOfLines={3} style={styles.body}>{item.description}</Text> : null}
                    <Text style={styles.itemMeta}>
                      {item.skill?.name ?? item.type} · {new Date(item.createdAt).toLocaleDateString()}
                    </Text>
                  </Pressable>
                ))}
              </Section>
            ) : null}

            {profile.levelHistory.length ? (
              <Section title="Level history" icon="trending-up-outline" accent={theme.accent}>
                {profile.levelHistory.slice(0, 5).map((item) => (
                  <View key={`${item.levelNumber}-${item.achievedAt}`} style={styles.historyRow}>
                    <View style={[styles.historyDot, { backgroundColor: theme.accent }]} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle}>Level {item.levelNumber} — {item.levelName}</Text>
                      <Text style={styles.itemMeta}>{new Date(item.achievedAt).toLocaleDateString()}</Text>
                    </View>
                  </View>
                ))}
              </Section>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function getInitials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase() || 'S';
}

function ProfileAvatar({
  avatarUrl,
  name,
  accent,
}: {
  avatarUrl: string | null;
  name: string;
  accent: string;
}) {
  const [failed, setFailed] = useState(false);
  return avatarUrl && !failed ? (
    <Image
      source={{ uri: avatarUrl }}
      style={styles.avatar}
      onError={() => setFailed(true)}
    />
  ) : (
    <Text style={[styles.initials, { color: accent }]}>{getInitials(name)}</Text>
  );
}

function StateScreen({ title, description, onBack }: { title: string; description: string; onBack?: boolean }) {
  const goBack = useAppBack('/(tabs)/discover');
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.statePanel}>
        <Text style={styles.stateTitle}>{title}</Text>
        <Text style={styles.stateText}>{description}</Text>
        {onBack ? <Pressable style={styles.retryButton} onPress={goBack}><Text style={styles.retryText}>Go back</Text></Pressable> : null}
      </View>
    </SafeAreaView>
  );
}

function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const status = error instanceof ApiError ? error.status : null;
  const notFound = status === 404;
  const forbidden = status === 403;
  return (
    <View style={styles.statePanel}>
      <Ionicons color={AuthColors.primary} name={notFound ? 'person-remove-outline' : 'cloud-offline-outline'} size={26} />
      <Text style={styles.stateTitle}>{notFound ? 'Profile not found' : forbidden ? 'This profile is not accessible' : 'Couldn&apos;t load profile'}</Text>
      <Text style={styles.stateText}>{error instanceof Error ? error.message : 'Please try again.'}</Text>
      <Pressable accessibilityRole="button" style={styles.retryButton} onPress={onRetry}>
        <Text style={styles.retryText}>Try again</Text>
      </Pressable>
    </View>
  );
}

function Section({ title, icon, accent, children }: { title: string; icon: keyof typeof Ionicons.glyphMap; accent: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeading}>
        <Ionicons color={accent} name={icon} size={17} />
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

function Stat({ value, label, accent }: { value: number; label: string; accent: string }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, { color: accent }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function ConnectionAction({ status, recipientId, accent, loading, onConnect }: { status: 'none' | 'sent' | 'received' | 'accepted' | 'blocked'; recipientId: string; accent: string; loading: boolean; onConnect: () => void }) {
  const [conversationError, setConversationError] = useState<string | null>(null);
  if (status === 'accepted') {
    return (
      <>
        <Pressable
          style={[styles.actionButton, { borderColor: accent }]}
          onPress={async () => {
            setConversationError(null);
            try {
              const conversation = await createConversation(recipientId);
              router.push({
                pathname: '/chat/[conversationId]',
                params: { conversationId: conversation.id },
              });
            } catch (error) {
              setConversationError(
                error instanceof Error
                  ? error.message
                  : 'Unable to open this conversation.',
              );
            }
          }}
        >
          <Ionicons color={accent} name="chatbubble-outline" size={16} />
          <Text style={[styles.actionText, { color: accent }]}>Message</Text>
        </Pressable>
        {conversationError ? (
          <Text style={styles.conversationError}>{conversationError}</Text>
        ) : null}
      </>
    );
  }
  const sent = status === 'sent';
  const received = status === 'received';
  const blocked = status === 'blocked';
  return (
    <Pressable disabled={sent || received || blocked || loading} style={[styles.actionButton, (sent || received) && styles.actionMuted, { borderColor: accent }]} onPress={onConnect}>
      <Ionicons color={accent} name={sent ? 'checkmark-circle-outline' : received ? 'person-outline' : 'person-add-outline'} size={16} />
      <Text style={[styles.actionText, { color: accent }]}>{loading ? 'Sending...' : sent ? 'Request Sent' : received ? 'Respond in Connections' : blocked ? 'Blocked' : 'Connect'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: AuthColors.background },
  content: { alignSelf: 'center', maxWidth: 560, paddingBottom: 28, paddingHorizontal: 20, width: '100%' },
  topBar: { alignItems: 'center', flexDirection: 'row', paddingVertical: 10 },
  backButton: { alignItems: 'center', backgroundColor: AuthColors.card, borderColor: AuthColors.border, borderRadius: 20, borderWidth: 1, height: 40, justifyContent: 'center', width: 40 },
  topBarTitle: { color: AuthColors.text, flex: 1, fontSize: 14, fontWeight: '700', marginLeft: 12 },
  profileCard: { alignItems: 'center', backgroundColor: AuthColors.card, borderRadius: 18, borderWidth: 1, marginTop: 12, padding: 24 },
  skeletonWide: { backgroundColor: '#ECE8DF', borderRadius: 12, height: 90, marginTop: 18, width: '100%' },
  skeletonLine: { backgroundColor: '#ECE8DF', borderRadius: 8, height: 16, marginTop: 14, width: '70%' },
  skeletonLineShort: { backgroundColor: '#ECE8DF', borderRadius: 8, height: 12, marginTop: 8, width: '45%' },
  hero: { alignItems: 'center', borderRadius: 20, borderWidth: 1, marginTop: 12, overflow: 'hidden', padding: 18 },
  motif: { alignItems: 'center', alignSelf: 'stretch', borderRadius: 14, height: 72, justifyContent: 'center', marginBottom: -18 },
  avatarFrame: { alignItems: 'center', backgroundColor: AuthColors.card, borderRadius: 48, borderWidth: 3, height: 96, justifyContent: 'center', marginTop: 0, overflow: 'hidden', width: 96 },
  avatar: { height: '100%', width: '100%' },
  initials: { fontSize: 26, fontWeight: '800' },
  name: { color: AuthColors.text, fontSize: 23, fontWeight: '800', marginTop: 10, textAlign: 'center' },
  designation: { fontSize: 12, fontWeight: '700', marginTop: 4, textAlign: 'center' },
  locationRow: { alignItems: 'center', flexDirection: 'row', marginTop: 7 },
  location: { color: AuthColors.secondary, fontSize: 11, marginLeft: 4 },
  availability: { color: AuthColors.secondary, fontSize: 11, marginTop: 7 },
  levelCard: { alignItems: 'center', alignSelf: 'stretch', borderRadius: 13, borderWidth: 1, flexDirection: 'row', justifyContent: 'space-between', marginTop: 16, padding: 12 },
  levelEra: { fontSize: 8, fontWeight: '900', letterSpacing: 1.2 },
  levelTitle: { color: AuthColors.text, fontSize: 12, fontWeight: '800', marginTop: 3 },
  levelBadge: { alignItems: 'center', borderRadius: 20, height: 40, justifyContent: 'center', width: 40 },
  levelNumber: { color: '#FFFFFF', fontSize: 14, fontWeight: '900' },
  actionButton: { alignItems: 'center', alignSelf: 'stretch', backgroundColor: AuthColors.card, borderRadius: 10, borderWidth: 1, flexDirection: 'row', gap: 7, justifyContent: 'center', marginTop: 12, minHeight: 42 },
  actionMuted: { opacity: 0.7 },
  actionText: { fontSize: 11, fontWeight: '800' },
  conversationError: { color: '#A12A24', fontSize: 10, marginTop: 7, textAlign: 'center' },
  section: { backgroundColor: AuthColors.card, borderColor: AuthColors.border, borderRadius: 16, borderWidth: 1, marginTop: 12, padding: 15 },
  sectionHeading: { alignItems: 'center', flexDirection: 'row', gap: 8, marginBottom: 10 },
  sectionTitle: { color: AuthColors.text, fontSize: 13, fontWeight: '800' },
  body: { color: AuthColors.secondary, fontSize: 11, lineHeight: 18 },
  statsRow: { flexDirection: 'row', gap: 7, marginTop: 12 },
  stat: { alignItems: 'center', backgroundColor: AuthColors.card, borderColor: AuthColors.border, borderRadius: 12, borderWidth: 1, flex: 1, paddingHorizontal: 4, paddingVertical: 12 },
  statValue: { fontSize: 17, fontWeight: '900' },
  statLabel: { color: AuthColors.secondary, fontSize: 8, marginTop: 4, textAlign: 'center' },
  skillRow: { alignItems: 'center', borderBottomWidth: 1, flexDirection: 'row', paddingVertical: 9 },
  itemTitle: { color: AuthColors.text, fontSize: 11, fontWeight: '700' },
  itemMeta: { color: AuthColors.secondary, fontSize: 9, marginTop: 3 },
  count: { fontSize: 9, fontWeight: '800' },
  evidenceItem: { borderLeftWidth: 2, marginBottom: 8, paddingLeft: 10, paddingVertical: 5 },
  historyRow: { alignItems: 'center', flexDirection: 'row', gap: 9, paddingVertical: 7 },
  historyDot: { borderRadius: 4, height: 8, width: 8 },
  statePanel: { alignItems: 'center', backgroundColor: AuthColors.card, borderColor: AuthColors.border, borderRadius: 16, borderWidth: 1, margin: 20, marginTop: 40, padding: 24 },
  stateTitle: { color: AuthColors.text, fontSize: 14, fontWeight: '800', marginTop: 8, textAlign: 'center' },
  stateText: { color: AuthColors.secondary, fontSize: 11, lineHeight: 17, marginTop: 7, textAlign: 'center' },
  retryButton: { borderColor: AuthColors.primary, borderRadius: 9, borderWidth: 1, marginTop: 14, minHeight: 40, minWidth: 120, alignItems: 'center', justifyContent: 'center' },
  retryText: { color: AuthColors.primary, fontSize: 11, fontWeight: '700' },
});
