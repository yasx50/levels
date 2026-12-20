import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuthColors } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useProfileLevel } from '@/hooks/useProfile';

export default function LevelDetails() {
  const { user } = useAuth();
  const level = useProfileLevel(user?.id ?? '');

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={level.isRefetching} onRefresh={() => void level.refetch()} />}
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <Pressable accessibilityRole="button" onPress={() => router.back()}><Ionicons name="chevron-back" size={22} color={AuthColors.text} /></Pressable>
          <Text style={styles.title}>SEN Level</Text>
          <View style={{ width: 22 }} />
        </View>
        {level.isPending ? (
          <View style={styles.state}><ActivityIndicator color={AuthColors.primary} /><Text style={styles.stateText}>Loading level details...</Text></View>
        ) : level.isError ? (
          <View style={styles.state}><Text style={styles.stateTitle}>Level details unavailable</Text><Pressable style={styles.retry} onPress={() => void level.refetch()}><Text style={styles.retryText}>Try again</Text></Pressable></View>
        ) : level.data ? (
          <>
            <View style={styles.hero}>
              <View style={styles.badge}><Text style={styles.badgeLabel}>LEVEL</Text><Text style={styles.badgeNumber}>{level.data.currentLevel ?? level.data.levelNumber}</Text></View>
              <View style={{ flex: 1 }}><Text style={styles.levelName}>{level.data.currentLevelName ?? level.data.level?.name}</Text><Text style={styles.score}>SEN score {Number(level.data.score).toFixed(1)}</Text></View>
            </View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Progress to Level {level.data.nextLevel ?? 'max'}</Text>
              <View style={styles.track}><View style={[styles.fill, { width: `${level.data.progress ?? 0}%` }]} /></View>
              <Text style={styles.progressValue}>{Math.round(level.data.progress ?? 0)}%</Text>
              {level.data.primaryMissingRequirement ? <Text style={styles.missing}>{level.data.primaryMissingRequirement}</Text> : null}
            </View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Five-pillar breakdown</Text>
              {level.data.breakdown?.pillars ? Object.entries(level.data.breakdown.pillars).map(([name, value]) => (
                <View key={name} style={styles.pillarRow}><Text style={styles.pillarName}>{name}</Text><View style={styles.pillarTrack}><View style={[styles.pillarFill, { width: `${value}%` }]} /></View><Text style={styles.pillarValue}>{Math.round(value)}</Text></View>
              )) : <Text style={styles.stateText}>No pillar data available.</Text>}
            </View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Requirements</Text>
              {level.data.requirements?.completed.map((item) => <Text key={item} style={styles.completed}>✓ {item}</Text>)}
              {level.data.requirements?.missing.map((item) => <Text key={item.key} style={styles.missingItem}>• {item.label}{item.estimatedRemaining ? ` — ${item.estimatedRemaining} remaining` : ''}</Text>)}
              {!level.data.requirements?.missing.length ? <Text style={styles.completed}>✓ All requirements complete</Text> : null}
            </View>
            <Pressable style={styles.historyButton} onPress={() => router.push('/levels/history')}><Text style={styles.historyText}>View level progression history</Text><Ionicons name="chevron-forward" size={16} color={AuthColors.primary} /></Pressable>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: AuthColors.background },
  content: { alignSelf: 'center', maxWidth: 560, paddingHorizontal: 20, paddingBottom: 30, width: '100%' },
  header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12 },
  title: { color: AuthColors.text, fontSize: 16, fontWeight: '800' },
  state: { alignItems: 'center', backgroundColor: AuthColors.card, borderRadius: 16, borderWidth: 1, borderColor: AuthColors.border, padding: 24 },
  stateTitle: { color: AuthColors.text, fontWeight: '700' },
  stateText: { color: AuthColors.secondary, fontSize: 11, marginTop: 8 },
  retry: { borderColor: AuthColors.primary, borderRadius: 8, borderWidth: 1, marginTop: 12, paddingHorizontal: 16, paddingVertical: 8 },
  retryText: { color: AuthColors.primary, fontWeight: '700' },
  hero: { alignItems: 'center', backgroundColor: AuthColors.card, borderColor: AuthColors.border, borderRadius: 16, borderWidth: 1, flexDirection: 'row', padding: 16 },
  badge: { alignItems: 'center', backgroundColor: '#F8EEE8', borderRadius: 13, height: 68, justifyContent: 'center', marginRight: 14, width: 68 },
  badgeLabel: { color: AuthColors.primary, fontSize: 8, fontWeight: '800' },
  badgeNumber: { color: AuthColors.primary, fontSize: 26, fontWeight: '800' },
  levelName: { color: AuthColors.text, fontSize: 18, fontWeight: '800' },
  score: { color: AuthColors.secondary, fontSize: 12, marginTop: 5 },
  card: { backgroundColor: AuthColors.card, borderColor: AuthColors.border, borderRadius: 16, borderWidth: 1, marginTop: 12, padding: 15 },
  cardTitle: { color: AuthColors.text, fontSize: 13, fontWeight: '800', marginBottom: 10 },
  track: { backgroundColor: '#F0EEE8', borderRadius: 4, height: 8, overflow: 'hidden' },
  fill: { backgroundColor: AuthColors.primary, height: '100%' },
  progressValue: { color: AuthColors.primary, fontSize: 12, fontWeight: '800', marginTop: 7 },
  missing: { color: AuthColors.secondary, fontSize: 11, lineHeight: 16, marginTop: 5 },
  pillarRow: { alignItems: 'center', flexDirection: 'row', marginTop: 8 },
  pillarName: { color: AuthColors.secondary, fontSize: 10, textTransform: 'capitalize', width: 96 },
  pillarTrack: { backgroundColor: '#F0EEE8', borderRadius: 3, flex: 1, height: 6, overflow: 'hidden' },
  pillarFill: { backgroundColor: AuthColors.primary, height: '100%' },
  pillarValue: { color: AuthColors.text, fontSize: 10, fontWeight: '700', textAlign: 'right', width: 35 },
  completed: { color: '#4F7562', fontSize: 11, marginTop: 4 },
  missingItem: { color: AuthColors.secondary, fontSize: 11, marginTop: 5 },
  historyButton: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, paddingVertical: 10 },
  historyText: { color: AuthColors.primary, fontSize: 12, fontWeight: '800' },
});
