import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DiscoveryPeopleList } from '@/components/discover/DiscoveryPeopleList';
import { DashboardHeader } from '@/components/home/DashboardHeader';
import { WelcomeBlock } from '@/components/home/WelcomeBlock';
import { LevelCard } from '@/components/home/LevelCard';
import { FeedCard } from '@/components/home/FeedCard';
import { AuthColors } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useDiscoveryFeed } from '@/hooks/useDiscover';
import { useProfileLevel } from '@/hooks/useProfile';
import { useNetworkFeed } from '@/hooks/useFeed';
import type { FeedScope, FeedType } from '@/services/feed';

export default function Home() {
  const { user } = useAuth();
  const discovery = useDiscoveryFeed(user?.id ?? '');
  const people = discovery.data?.pages.flatMap((page) => page.people) ?? [];
  const levelProgress = useProfileLevel(user?.id ?? '');
  const firstName = user?.name.trim().split(/\s+/)[0];
  const [feedScope, setFeedScope] = useState<FeedScope>('for-you');
  const [feedType, setFeedType] = useState<FeedType>('all');
  const feed = useNetworkFeed(user?.id ?? '', feedScope, feedType);
  const feedItems = feed.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            colors={[AuthColors.primary]}
            refreshing={discovery.isRefetching || feed.isRefetching}
            tintColor={AuthColors.primary}
            onRefresh={() => {
              void discovery.refetch();
              void feed.refetch();
            }}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <DashboardHeader avatar={user?.image ?? undefined} />
        <WelcomeBlock firstName={firstName} />
        {levelProgress.data ? (
          <LevelCard
            level={{
              number: levelProgress.data.currentLevel ?? levelProgress.data.levelNumber,
              name: levelProgress.data.currentLevelName ?? levelProgress.data.level?.name,
              description: levelProgress.data.primaryMissingRequirement ?? levelProgress.data.level?.description ?? undefined,
              progress: levelProgress.data.progress,
              nextLevel: levelProgress.data.nextLevel
                ? { number: levelProgress.data.nextLevel, name: levelProgress.data.nextLevelName ?? undefined }
                : undefined,
            }}
            onViewEvolution={() => router.push('/levels')}
          />
        ) : levelProgress.isPending ? (
          <View style={styles.statePanel}>
            <ActivityIndicator color={AuthColors.primary} size="small" />
            <Text style={styles.stateText}>Loading your SEN level...</Text>
          </View>
        ) : levelProgress.isError ? (
          <View style={styles.statePanel}>
            <Text style={styles.errorTitle}>Level progress unavailable</Text>
            <Pressable style={styles.retryButton} onPress={() => void levelProgress.refetch()}>
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : null}
        <View style={styles.quickHeading}>
          <Text style={styles.sectionTitle}>Your Evolution</Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickActions}
        >
          <Pressable
            accessibilityRole="button"
            style={styles.quickAction}
            onPress={() => router.push('/evidence/add')}
          >
            <View style={styles.quickIcon}>
              <Ionicons color={AuthColors.primary} name="briefcase-outline" size={18} />
            </View>
            <Text style={styles.quickLabel}>Add Project</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            style={styles.quickAction}
            onPress={() => router.push('/skills/add')}
          >
            <View style={styles.quickIcon}>
              <Ionicons color={AuthColors.primary} name="sparkles-outline" size={18} />
            </View>
            <Text style={styles.quickLabel}>Add Skill</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            style={styles.quickAction}
            onPress={() => router.push('/evidence/add')}
          >
            <View style={styles.quickIcon}>
              <Ionicons color={AuthColors.primary} name="document-text-outline" size={18} />
            </View>
            <Text style={styles.quickLabel}>Add Evidence</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            style={styles.quickAction}
            onPress={() => router.push('/(tabs)/profile')}
          >
            <View style={styles.quickIcon}>
              <Ionicons color={AuthColors.primary} name="person-outline" size={18} />
            </View>
            <Text style={styles.quickLabel}>View Profile</Text>
          </Pressable>
        </ScrollView>

        <View style={styles.feedHeading}>
          <Text style={styles.feedTitle}>Your Network</Text>
          <Text style={styles.feedSubtitle}>
            See what your network is building, learning and achieving.
          </Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
        >
          {([
            ['for-you', 'all', 'For You'],
            ['connections', 'all', 'Connections'],
            ['for-you', 'projects', 'Projects'],
            ['for-you', 'achievements', 'Achievements'],
          ] as [FeedScope, FeedType, string][]).map(([scope, type, label]) => {
            const selected = feedScope === scope && feedType === type;
            return (
              <Pressable
                key={label}
                accessibilityRole="button"
                style={[styles.filter, selected && styles.filterSelected]}
                onPress={() => {
                  setFeedScope(scope);
                  setFeedType(type);
                }}
              >
                <Text style={[styles.filterText, selected && styles.filterTextSelected]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {feed.isPending ? (
          <View style={styles.statePanel}>
            <ActivityIndicator color={AuthColors.primary} size="small" />
            <Text style={styles.stateText}>Loading your network...</Text>
          </View>
        ) : feed.isError ? (
          <View style={styles.statePanel}>
            <Ionicons color={AuthColors.primary} name="cloud-offline-outline" size={24} />
            <Text style={styles.errorTitle}>We couldn&apos;t load your network</Text>
            <Text style={styles.errorText}>Please check your connection and try again.</Text>
            <Pressable
              accessibilityRole="button"
              style={styles.retryButton}
              onPress={() => void feed.refetch()}
            >
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : feedItems.length ? (
          <>
            {feedItems.map((item) => (
              <FeedCard key={item.id} item={item} />
            ))}
            {feed.hasNextPage ? (
              <Pressable
                accessibilityRole="button"
                disabled={feed.isFetchingNextPage}
                style={styles.loadMoreButton}
                onPress={() => void feed.fetchNextPage()}
              >
                {feed.isFetchingNextPage ? (
                  <ActivityIndicator color={AuthColors.primary} />
                ) : (
                  <Text style={styles.viewAll}>Load more</Text>
                )}
              </Pressable>
            ) : null}
          </>
        ) : (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons color={AuthColors.primary} name="people-outline" size={24} />
            </View>
            <Text style={styles.errorTitle}>Your network is just getting started.</Text>
            <Text style={styles.errorText}>
              Connect with people, explore their projects and discover what others are building.
            </Text>
            <View style={styles.emptyActions}>
              <Pressable
                accessibilityRole="button"
                style={styles.emptyPrimary}
                onPress={() => router.push('/discover/people')}
              >
                <Text style={styles.emptyPrimaryText}>Discover People</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                style={styles.emptySecondary}
                onPress={() => router.push('/evidence/add')}
              >
                <Text style={styles.retryText}>Add Your First Project</Text>
              </Pressable>
            </View>
          </View>
        )}

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>People to discover</Text>
          <Pressable
            accessibilityRole="button"
            hitSlop={6}
            onPress={() => router.push('/discover/people')}
          >
            <Text style={styles.viewAll}>View all</Text>
          </Pressable>
        </View>

        {discovery.isPending && (
          <View style={styles.statePanel}>
            <ActivityIndicator color={AuthColors.primary} size="small" />
            <Text style={styles.stateText}>Loading people...</Text>
            <View style={styles.skeletonCard} />
            <View style={styles.skeletonCard} />
          </View>
        )}

        {discovery.isError && (
          <View style={styles.statePanel}>
            <Ionicons
              color={AuthColors.primary}
              name="cloud-offline-outline"
              size={24}
            />
            <Text style={styles.errorTitle}>We couldn&apos;t load people</Text>
            <Text style={styles.errorText}>
              {discovery.error instanceof Error
                ? discovery.error.message
                : 'Please check your connection and try again.'}
            </Text>
            <Pressable
              accessibilityRole="button"
              style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}
              onPress={() => {
                void discovery.refetch();
              }}
            >
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        )}

        {people.length ? (
          <>
            <DiscoveryPeopleList people={people.slice(0, 3)} />
            {discovery.hasNextPage ? (
              <Pressable
                accessibilityRole="button"
                disabled={discovery.isFetchingNextPage}
                style={styles.loadMoreButton}
                onPress={() => void discovery.fetchNextPage()}
              >
                {discovery.isFetchingNextPage ? (
                  <ActivityIndicator color={AuthColors.primary} />
                ) : (
                  <Text style={styles.viewAll}>Load more people</Text>
                )}
              </Pressable>
            ) : null}
          </>
        ) : null}

        {!discovery.isPending &&
        !discovery.isError &&
        discovery.data?.pages[0]?.people.length === 0 && (
          <View style={styles.statePanel}>
            <Ionicons
              color={AuthColors.primary}
              name="people-outline"
              size={24}
            />
            <Text style={styles.errorTitle}>No people to discover yet</Text>
            <Text style={styles.errorText}>
              There are no other profiles available right now.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: AuthColors.background,
    flex: 1,
  },
  quickHeading: {
    marginBottom: 10,
  },
  quickActions: {
    gap: 8,
    paddingRight: 4,
  },
  quickAction: {
    alignItems: 'center',
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 12,
    borderWidth: 1,
    height: 70,
    justifyContent: 'center',
    width: 92,
  },
  quickIcon: {
    alignItems: 'center',
    backgroundColor: AuthColors.iconBackground,
    borderRadius: 14,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  quickLabel: {
    color: AuthColors.text,
    fontSize: 10,
    fontWeight: '700',
    marginTop: 6,
  },
  feedHeading: {
    marginBottom: 10,
    marginTop: 22,
  },
  feedTitle: {
    color: AuthColors.text,
    fontSize: 18,
    fontWeight: '800',
  },
  feedSubtitle: {
    color: AuthColors.secondary,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
  },
  filters: {
    gap: 8,
    marginBottom: 12,
  },
  filter: {
    alignItems: 'center',
    borderColor: AuthColors.border,
    borderRadius: 16,
    borderWidth: 1,
    minHeight: 32,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  filterSelected: {
    backgroundColor: AuthColors.primary,
    borderColor: AuthColors.primary,
  },
  filterText: {
    color: AuthColors.secondary,
    fontSize: 11,
    fontWeight: '700',
  },
  filterTextSelected: {
    color: '#FFFFFF',
  },
  emptyState: {
    alignItems: 'center',
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 8,
    paddingHorizontal: 18,
    paddingVertical: 24,
  },
  emptyIcon: {
    alignItems: 'center',
    backgroundColor: AuthColors.iconBackground,
    borderRadius: 22,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  emptyActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  emptyPrimary: {
    alignItems: 'center',
    backgroundColor: AuthColors.primary,
    borderRadius: 9,
    justifyContent: 'center',
    minHeight: 38,
    paddingHorizontal: 12,
  },
  emptyPrimaryText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  emptySecondary: {
    alignItems: 'center',
    borderColor: AuthColors.primary,
    borderRadius: 9,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 38,
    paddingHorizontal: 12,
  },
  loadMoreButton: {
    alignItems: 'center',
    borderColor: AuthColors.border,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    marginBottom: 12,
    minHeight: 42,
  },
  content: {
    alignSelf: 'center',
    maxWidth: 560,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 22,
    width: '100%',
  },
  sectionHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    marginTop: 18,
  },
  sectionTitle: {
    color: AuthColors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  viewAll: {
    color: AuthColors.primary,
    fontSize: 10,
    fontWeight: '700',
  },
  statePanel: {
    alignItems: 'center',
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 24,
    padding: 22,
  },
  stateText: {
    color: AuthColors.secondary,
    fontSize: 12,
    marginTop: 10,
  },
  skeletonCard: {
    alignSelf: 'stretch',
    backgroundColor: '#F3F1E9',
    borderRadius: 12,
    height: 72,
    marginTop: 12,
  },
  errorTitle: {
    color: AuthColors.text,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 10,
    textAlign: 'center',
  },
  errorText: {
    color: AuthColors.secondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 6,
    textAlign: 'center',
  },
  retryButton: {
    alignItems: 'center',
    borderColor: AuthColors.primary,
    borderRadius: 9,
    borderWidth: 1,
    marginTop: 15,
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  retryText: {
    color: AuthColors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.75,
  },
});
