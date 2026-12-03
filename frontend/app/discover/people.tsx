import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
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

export default function DiscoverPeople() {
  const { user } = useAuth();
  const params = useLocalSearchParams<{ query?: string }>();
  const discovery = useDiscoveryFeed(user?.id ?? '');
  const [search, setSearch] = useState(
    typeof params.query === 'string' ? params.query : '',
  );

  const people = useMemo(() => {
    const query = search.trim().toLowerCase();
    const availablePeople = discovery.data?.people ?? [];
    if (!query) return availablePeople;
    return availablePeople.filter((person) =>
      [
        person.name,
        person.username ?? '',
        person.designation,
        person.description,
        ...person.skills,
      ]
        .join(' ')
        .toLowerCase()
        .includes(query),
    );
  }, [discovery.data?.people, search]);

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
            onPress={() => router.back()}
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
            <DiscoveryPeopleList
              people={people}
              receivedUserIds={discovery.data?.receivedUserIds ?? []}
              sentUserIds={discovery.data?.sentUserIds ?? []}
              acceptedUserIds={discovery.data?.acceptedUserIds ?? []}
            />
            {people.length === 0 ? (
              <View style={styles.emptyPanel}>
                <Text style={styles.emptyTitle}>
                  {discovery.data?.people.length === 0
                    ? 'No people to discover yet'
                    : 'No people found'}
                </Text>
                <Text style={styles.emptyDescription}>
                  {discovery.data?.people.length === 0
                    ? 'There are no other profiles available right now.'
                    : 'Try a name, role, or skill in the search.'}
                </Text>
              </View>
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
});
