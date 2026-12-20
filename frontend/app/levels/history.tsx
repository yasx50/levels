import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuthColors } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useProfileLevel } from '@/hooks/useProfile';

export default function LevelHistory() {
  const { user } = useAuth();
  const level = useProfileLevel(user?.id ?? '');
  const history = level.data?.levelHistory ?? [];

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={level.isRefetching} onRefresh={() => void level.refetch()} />}
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <Pressable accessibilityRole="button" onPress={() => router.back()}><Ionicons name="chevron-back" size={22} color={AuthColors.text} /></Pressable>
          <Text style={styles.title}>Level History</Text>
          <View style={{ width: 22 }} />
        </View>
        {level.isPending ? <View style={styles.state}><ActivityIndicator color={AuthColors.primary} /><Text style={styles.stateText}>Loading history...</Text></View>
          : level.isError ? <View style={styles.state}><Text style={styles.stateTitle}>History unavailable</Text><Pressable style={styles.retry} onPress={() => void level.refetch()}><Text style={styles.retryText}>Try again</Text></Pressable></View>
          : history.length ? history.map((item) => (
              <View key={item.id} style={styles.historyCard}>
                <View style={styles.historyBadge}><Text style={styles.historyBadgeText}>{item.levelNumber}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.historyTitle}>Reached Level {item.levelNumber}</Text>
                  {item.previousLevelNumber ? <Text style={styles.historyMeta}>From Level {item.previousLevelNumber}</Text> : null}
                  <Text style={styles.historyMeta}>{new Date(item.achievedAt).toLocaleDateString()} · Score {Number(item.scoreAtTime).toFixed(1)}</Text>
                  {item.reason ? <Text style={styles.historyReason}>{item.reason}</Text> : null}
                </View>
              </View>
            )) : (
              <View style={styles.state}><Ionicons name="trophy-outline" size={24} color={AuthColors.primary} /><Text style={styles.stateTitle}>No level changes yet</Text><Text style={styles.stateText}>Your first progression will appear here.</Text></View>
            )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: AuthColors.background },
  content: { alignSelf: 'center', maxWidth: 560, paddingHorizontal: 20, paddingBottom: 30, width: '100%' },
  header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12 },
  title: { color: AuthColors.text, fontSize: 16, fontWeight: '800' },
  state: { alignItems: 'center', backgroundColor: AuthColors.card, borderColor: AuthColors.border, borderRadius: 16, borderWidth: 1, padding: 24 },
  stateTitle: { color: AuthColors.text, fontSize: 13, fontWeight: '700', marginTop: 8 },
  stateText: { color: AuthColors.secondary, fontSize: 11, marginTop: 6 },
  retry: { borderColor: AuthColors.primary, borderRadius: 8, borderWidth: 1, marginTop: 12, paddingHorizontal: 16, paddingVertical: 8 },
  retryText: { color: AuthColors.primary, fontWeight: '700' },
  historyCard: { alignItems: 'center', backgroundColor: AuthColors.card, borderColor: AuthColors.border, borderRadius: 16, borderWidth: 1, flexDirection: 'row', marginTop: 10, padding: 14 },
  historyBadge: { alignItems: 'center', backgroundColor: '#F8EEE8', borderRadius: 11, height: 54, justifyContent: 'center', marginRight: 12, width: 54 },
  historyBadgeText: { color: AuthColors.primary, fontSize: 20, fontWeight: '800' },
  historyTitle: { color: AuthColors.text, fontSize: 13, fontWeight: '800' },
  historyMeta: { color: AuthColors.secondary, fontSize: 10, marginTop: 3 },
  historyReason: { color: AuthColors.secondary, fontSize: 10, lineHeight: 14, marginTop: 5 },
});
