import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DiscoveryPeopleList } from '@/components/discover/DiscoveryPeopleList';
import { AuthColors } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useDiscoveryFeed } from '@/hooks/useDiscover';
import { useAppBack } from '@/hooks/useAppBack';

export default function DiscoverPeople() {
  const { user } = useAuth();
  const params = useLocalSearchParams<{ query?: string }>();
  const [search, setSearch] = useState(
    typeof params.query === 'string' ? params.query : '',
  );
  const [location, setLocation] = useState('');
  const discovery = useDiscoveryFeed(user?.id ?? '', search, location);
  const goBack = useAppBack('/(tabs)/discover');
  const people = discovery.data?.pages.flatMap((page) => page.people) ?? [];
  const hasSearch = search.trim().length > 0 || location.trim().length > 0;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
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
        <View style={styles.topBar}>
          <Pressable
            accessibilityLabel="Go back"
            accessibilityRole="button"
            hitSlop={8}
            style={styles.backButton}
            onPress={goBack}
          >
            <Ionicons color={AuthColors.text} name="arrow-back" size={20} />
          </Pressable>
          <Text style={styles.topBarTitle}>Discover people</Text>
        </View>

        <View style={styles.searchBox}>
          <Ionicons color={AuthColors.muted} name="search-outline" size={18} />
          <TextInput
            accessibilityLabel="Search people"
            autoCapitalize="none"
            placeholder="Search people..."
            placeholderTextColor={AuthColors.muted}
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
          />
          {search ? (
            <Pressable
              accessibilityLabel="Clear search"
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => setSearch('')}
            >
              <Ionicons color={AuthColors.secondary} name="close-circle" size={18} />
            </Pressable>
          ) : null}
        </View>
        <View style={[styles.searchBox, styles.locationFilter]}>
          <Ionicons color={AuthColors.muted} name="location-outline" size={18} />
          <TextInput
            accessibilityLabel="Filter by location"
            autoCapitalize="words"
            placeholder="Filter by public location"
            placeholderTextColor={AuthColors.muted}
            style={styles.searchInput}
            value={location}
            onChangeText={setLocation}
          />
          {location ? (
            <Pressable
              accessibilityLabel="Clear location filter"
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => setLocation('')}
            >
              <Ionicons color={AuthColors.secondary} name="close-circle" size={18} />
            </Pressable>
          ) : null}
        </View>

        {discovery.isPending ? (
          <View style={styles.statePanel}>
            <ActivityIndicator color={AuthColors.primary} />
            <Text style={styles.stateText}>Loading people...</Text>
            <View style={styles.skeletonCard} />
            <View style={styles.skeletonCard} />
          </View>
        ) : discovery.isError ? (
          <View style={styles.emptyPanel}>
            <Text style={styles.emptyTitle}>We couldn&apos;t load people</Text>
            <Text style={styles.emptyDescription}>
              {discovery.error instanceof Error
                ? discovery.error.message
                : 'Please check your connection and try again.'}
            </Text>
            <Pressable
              accessibilityRole="button"
              style={styles.retryButton}
              onPress={() => void discovery.refetch()}
            >
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <Text style={styles.resultTitle}>
              {people.length} {people.length === 1 ? 'person' : 'people'}
            </Text>
            <DiscoveryPeopleList people={people} />
            {people.length === 0 ? (
              <View style={styles.emptyPanel}>
                <Text style={styles.emptyTitle}>
                  {!hasSearch
                    ? 'No people to discover yet'
                    : 'No people found'}
                </Text>
                <Text style={styles.emptyDescription}>
                  {!hasSearch
                    ? 'There are no other profiles available right now.'
                    : 'Try a name, role, field, bio, skill, or another location.'}
                </Text>
              </View>
            ) : null}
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
                  <Text style={styles.loadMoreText}>Load more people</Text>
                )}
              </Pressable>
            ) : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: AuthColors.background, flex: 1 },
  content: {
    alignSelf: 'center',
    maxWidth: 560,
    paddingBottom: 24,
    paddingHorizontal: 20,
    width: '100%',
  },
  topBar: {
    alignItems: 'center',
    flexDirection: 'row',
    paddingBottom: 14,
    paddingTop: 10,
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
  topBarTitle: {
    color: AuthColors.text,
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 12,
  },
  searchBox: {
    alignItems: 'center',
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    minHeight: 48,
    paddingHorizontal: 13,
  },
  searchInput: {
    color: AuthColors.text,
    flex: 1,
    fontSize: 12,
    paddingHorizontal: 9,
  },
  locationFilter: {
    marginTop: 8,
  },
  resultTitle: {
    color: AuthColors.secondary,
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 11,
    marginTop: 16,
  },
  statePanel: {
    alignItems: 'center',
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
  },
  stateText: {
    color: AuthColors.secondary,
    fontSize: 11,
    marginTop: 8,
  },
  skeletonCard: {
    alignSelf: 'stretch',
    backgroundColor: '#F3F1E9',
    borderRadius: 12,
    height: 72,
    marginTop: 12,
  },
  emptyPanel: {
    alignItems: 'center',
    backgroundColor: AuthColors.card,
    borderColor: AuthColors.border,
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
  },
  emptyTitle: {
    color: AuthColors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  emptyDescription: {
    color: AuthColors.secondary,
    fontSize: 11,
    marginTop: 6,
  },
  retryButton: {
    borderColor: AuthColors.primary,
    borderRadius: 9,
    borderWidth: 1,
    justifyContent: 'center',
    marginTop: 12,
    minHeight: 38,
    paddingHorizontal: 16,
  },
  retryText: {
    color: AuthColors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  loadMoreButton: {
    alignItems: 'center',
    borderColor: AuthColors.border,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    marginTop: 8,
    minHeight: 44,
  },
  loadMoreText: {
    color: AuthColors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
});
