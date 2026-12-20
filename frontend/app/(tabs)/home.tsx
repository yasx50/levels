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
import { SafeAreaView } from 'react-native-safe-area-context';

import { DiscoveryPeopleList } from '@/components/discover/DiscoveryPeopleList';
import { DashboardHeader } from '@/components/home/DashboardHeader';
import { WelcomeBlock } from '@/components/home/WelcomeBlock';
import { LevelCard } from '@/components/home/LevelCard';
import { AuthColors } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useDiscoveryFeed } from '@/hooks/useDiscover';
import { useProfileLevel } from '@/hooks/useProfile';

export default function Home() {
  const { user } = useAuth();
  const discovery = useDiscoveryFeed(user?.id ?? '');
  const people = discovery.data?.pages.flatMap((page) => page.people) ?? [];
  const levelProgress = useProfileLevel(user?.id ?? '');
  const firstName = user?.name.trim().split(/\s+/)[0];

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            colors={[AuthColors.primary]}
            refreshing={discovery.isRefetching}
            tintColor={AuthColors.primary}
            onRefresh={() => void discovery.refetch()}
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
            <DiscoveryPeopleList people={people} />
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
