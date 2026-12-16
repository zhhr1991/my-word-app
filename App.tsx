import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert, FlatList, Keyboard, Modal, Pressable, ScrollView, StyleSheet,
  Text, TextInput, View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { colors } from './src/theme/colors';
import { migrateDbIfNeeded, saveWord, updateWord } from './src/db/database';
import { useIncomingText } from './src/hooks/useIncomingText';
import type { Word } from './src/types/word';

function AppContent() {
  const db = useSQLiteContext();
  const [words, setWords] = useState<Word[]>([]);
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'words' | 'review'>('words');
  const [toast, setToast] = useState('');
  const [selected, setSelected] = useState<Word | null>(null);
  const [definition, setDefinition] = useState('');
  const [translation, setTranslation] = useState('');
  const [example, setExample] = useState('');
  const [manualWord, setManualWord] = useState('');
  const [addOpen, setAddOpen] = useState(false);

  const loadWords = useCallback(async () => {
    const rows = await db.getAllAsync<Word>('SELECT * FROM words ORDER BY createdAt DESC, id DESC');
    setWords(rows);
  }, [db]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => setToast(''), 2200);
  }, []);

  const receiveWord = useCallback(async (value: string) => {
    const cleaned = value.trim().split(/\s+/).slice(0, 8).join(' ');
    if (!cleaned) return;
    const result = await saveWord(db, cleaned);
    await loadWords();
    showToast(result.reason === 'duplicate' ? 'This word is already in your list' : 'Word saved to My Words');
  }, [db, loadWords, showToast]);

  useIncomingText(receiveWord);

  React.useEffect(() => { loadWords(); }, [loadWords]);

  const filteredWords = useMemo(() => words.filter((word) =>
    word.term.toLowerCase().includes(query.toLowerCase()) ||
    (word.translation || '').toLowerCase().includes(query.toLowerCase())
  ), [words, query]);

  const openDetails = (word: Word) => {
    setSelected(word);
    setDefinition(word.definition || '');
    setTranslation(word.translation || '');
    setExample(word.example || '');
  };

  const saveDetails = async () => {
    if (!selected) return;
    await updateWord(db, selected.id, { definition, translation, example });
    setSelected(null);
    await loadWords();
    showToast('Details updated');
  };

  const removeWord = () => {
    if (!selected) return;
    Alert.alert('Delete word?', `Remove “${selected.term}” from your vocabulary?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        await db.runAsync('DELETE FROM words WHERE id = ?', selected.id);
        setSelected(null);
        await loadWords();
      } }
    ]);
  };

  const addManually = async () => {
    const value = manualWord.trim();
    if (!value) return;
    await receiveWord(value);
    setManualWord('');
    setAddOpen(false);
    Keyboard.dismiss();
  };

  const needsReview = words.filter((word) => !word.definition && !word.translation).length;
  const visibleWords = activeTab === 'review'
    ? filteredWords.filter((word) => !word.definition && !word.translation)
    : filteredWords;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>YOUR PERSONAL VOCABULARY</Text>
          <Text style={styles.brand}>My Words<Text style={styles.brandDot}>.</Text></Text>
        </View>
        <Pressable style={styles.avatar} onPress={() => showToast('Your words stay on this device')}>
          <Text style={styles.avatarText}>MW</Text>
        </Pressable>
      </View>

      <View style={styles.hero}>
        <View style={styles.heroCopy}>
          <Text style={styles.heroLabel}>YOUR COLLECTION</Text>
          <Text style={styles.heroNumber}>{words.length}</Text>
          <Text style={styles.heroCaption}>words collected</Text>
        </View>
        <View style={styles.heroIcon}><Text style={styles.heroGlyph}>Aa</Text></View>
        <View style={styles.heroBottom}>
          <Text style={styles.heroBottomText}>Small words. Bigger worlds.</Text>
          <Text style={styles.heroBottomText}>✦</Text>
        </View>
      </View>

      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>My vocabulary</Text>
        <Pressable onPress={() => setAddOpen(true)} style={styles.addButton}>
          <Text style={styles.addButtonText}>＋ Add word</Text>
        </Pressable>
      </View>

      <View style={styles.searchBox}>
        <Text style={styles.searchIcon}>⌕</Text>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search your words..."
          placeholderTextColor={colors.muted}
          style={styles.searchInput}
          returnKeyType="search"
        />
        {query.length > 0 && <Pressable onPress={() => setQuery('')}><Text style={styles.clearText}>×</Text></Pressable>}
      </View>

      <View style={styles.tabs}>
        <Pressable onPress={() => setActiveTab('words')} style={[styles.tab, activeTab === 'words' && styles.tabActive]}>
          <Text style={[styles.tabText, activeTab === 'words' && styles.tabTextActive]}>All words</Text>
          <Text style={[styles.tabCount, activeTab === 'words' && styles.tabCountActive]}>{words.length}</Text>
        </Pressable>
        <Pressable onPress={() => setActiveTab('review')} style={[styles.tab, activeTab === 'review' && styles.tabActive]}>
          <Text style={[styles.tabText, activeTab === 'review' && styles.tabTextActive]}>To complete</Text>
          <Text style={[styles.tabCount, activeTab === 'review' && styles.tabCountActive]}>{needsReview}</Text>
        </Pressable>
      </View>

      <FlatList
        data={visibleWords}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}><Text style={styles.emptyGlyph}>Aa</Text></View>
            <Text style={styles.emptyTitle}>{query ? 'No words found' : activeTab === 'review' ? 'All caught up' : 'Your word collection starts here'}</Text>
            <Text style={styles.emptyText}>{query ? 'Try another search.' : activeTab === 'review' ? 'You have completed the details for your saved words.' : 'Select a word in any app and choose My Words from the text menu or Share.'}</Text>
            {!query && activeTab === 'words' && <Pressable style={styles.emptyAction} onPress={() => setAddOpen(true)}><Text style={styles.emptyActionText}>Add your first word</Text></Pressable>}
          </View>
        }
        renderItem={({ item, index }) => (
          <Pressable style={styles.wordRow} onPress={() => openDetails(item)}>
            <View style={styles.wordIndex}><Text style={styles.wordIndexText}>{String(index + 1).padStart(2, '0')}</Text></View>
            <View style={styles.wordInfo}>
              <Text style={styles.wordTerm}>{item.term}</Text>
              <Text style={styles.wordMeta} numberOfLines={1}>{item.translation || item.definition || 'Tap to add meaning and an example'}</Text>
            </View>
            <View style={[styles.statusDot, (item.definition || item.translation) && styles.statusDone]} />
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        )}
      />

      <View style={styles.bottomBar}>
        <View style={styles.bottomItem}><Text style={styles.bottomIcon}>▤</Text><Text style={styles.bottomActive}>Vocabulary</Text></View>
        <View style={styles.bottomItem}><Text style={styles.bottomIconMuted}>◷</Text><Text style={styles.bottomMuted}>Review</Text></View>
        <View style={styles.bottomItem}><Text style={styles.bottomIconMuted}>⚙</Text><Text style={styles.bottomMuted}>Settings</Text></View>
      </View>

      {toast ? <View style={styles.toast}><Text style={styles.toastText}>✓  {toast}</Text></View> : null}

      <Modal visible={addOpen} transparent animationType="fade" onRequestClose={() => setAddOpen(false)}>
        <View style={styles.modalBackdrop}><View style={styles.modalCard}>
          <Text style={styles.modalEyebrow}>GROW YOUR VOCABULARY</Text>
          <Text style={styles.modalTitle}>Add a word</Text>
          <TextInput autoFocus value={manualWord} onChangeText={setManualWord} placeholder="Type a word or phrase" placeholderTextColor={colors.muted} style={styles.field} onSubmitEditing={addManually} returnKeyType="done" />
          <View style={styles.modalActions}>
            <Pressable onPress={() => setAddOpen(false)} style={styles.cancelButton}><Text style={styles.cancelText}>Cancel</Text></Pressable>
            <Pressable onPress={addManually} style={styles.primaryButton}><Text style={styles.primaryText}>Save word</Text></Pressable>
          </View>
        </View></View>
      </Modal>

      <Modal visible={!!selected} transparent animationType="slide" onRequestClose={() => setSelected(null)}>
        <View style={styles.sheetBackdrop}><View style={styles.sheet}>
          <View style={styles.sheetHandle} />
          <View style={styles.detailTop}><View style={{ flex: 1 }}><Text style={styles.modalEyebrow}>YOUR WORD</Text><Text style={styles.detailWord}>{selected?.term}</Text></View><Pressable onPress={() => setSelected(null)} style={styles.closeButton}><Text style={styles.closeText}>×</Text></Pressable></View>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <Text style={styles.inputLabel}>MEANING / DEFINITION</Text>
            <TextInput value={definition} onChangeText={setDefinition} placeholder="Write a simple English definition..." placeholderTextColor={colors.muted} multiline style={[styles.field, styles.multiline]} />
            <Text style={styles.inputLabel}>TRANSLATION</Text>
            <TextInput value={translation} onChangeText={setTranslation} placeholder="Add your translation..." placeholderTextColor={colors.muted} style={styles.field} />
            <Text style={styles.inputLabel}>EXAMPLE SENTENCE</Text>
            <TextInput value={example} onChangeText={setExample} placeholder="Write an example sentence..." placeholderTextColor={colors.muted} multiline style={[styles.field, styles.multiline]} />
            <Text style={styles.helperText}>You can complete these details whenever you like. Your word is already saved.</Text>
            <Pressable style={styles.saveDetailsButton} onPress={saveDetails}><Text style={styles.saveDetailsText}>Save details</Text></Pressable>
            <Pressable style={styles.deleteButton} onPress={removeWord}><Text style={styles.deleteText}>Delete word</Text></Pressable>
          </ScrollView>
        </View></View>
      </Modal>
    </SafeAreaView>
  );
}

export default function App() {
  return <SQLiteProvider databaseName="my-words.db" onInit={migrateDbIfNeeded}><AppContent /></SQLiteProvider>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  eyebrow: { fontSize: 9, letterSpacing: 2.1, color: colors.muted, fontWeight: '700' },
  brand: { marginTop: 4, fontSize: 28, color: colors.text, fontWeight: '700', letterSpacing: -1.1 },
  brandDot: { color: colors.bronze },
  avatar: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.sagePale, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.sageDeep, fontSize: 12, fontWeight: '800', letterSpacing: 1 },
  hero: { marginHorizontal: 20, borderRadius: 22, backgroundColor: colors.sagePale, minHeight: 145, padding: 20, overflow: 'hidden' },
  heroCopy: { zIndex: 1 }, heroLabel: { color: colors.sageDeep, fontSize: 9, letterSpacing: 1.8, fontWeight: '800' },
  heroNumber: { color: colors.text, fontSize: 43, fontWeight: '700', lineHeight: 51, marginTop: 5 },
  heroCaption: { color: colors.sageDeep, fontSize: 12 },
  heroIcon: { position: 'absolute', right: 23, top: 22, width: 94, height: 94, borderRadius: 47, backgroundColor: '#DCE5D8', alignItems: 'center', justifyContent: 'center' },
  heroGlyph: { color: '#91A18F', fontSize: 42, fontWeight: '300' },
  heroBottom: { position: 'absolute', left: 20, right: 20, bottom: 14, flexDirection: 'row', justifyContent: 'space-between' },
  heroBottomText: { color: '#7D8D7D', fontSize: 10, letterSpacing: 0.4 },
  sectionRow: { marginHorizontal: 24, marginTop: 25, marginBottom: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { color: colors.text, fontSize: 17, fontWeight: '700', letterSpacing: -0.3 },
  addButton: { backgroundColor: colors.text, borderRadius: 11, paddingHorizontal: 13, paddingVertical: 9 },
  addButtonText: { color: colors.white, fontSize: 11, fontWeight: '700' },
  searchBox: { marginHorizontal: 20, height: 46, borderRadius: 13, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14 },
  searchIcon: { fontSize: 23, color: colors.muted, marginRight: 9, marginTop: -4 },
  searchInput: { flex: 1, color: colors.text, fontSize: 13, paddingVertical: 0 }, clearText: { color: colors.muted, fontSize: 22, paddingHorizontal: 3 },
  tabs: { flexDirection: 'row', marginHorizontal: 24, marginTop: 17, borderBottomWidth: 1, borderColor: colors.border, gap: 22 },
  tab: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingBottom: 11, borderBottomWidth: 2, borderColor: 'transparent' },
  tabActive: { borderColor: colors.sageDeep }, tabText: { color: colors.muted, fontSize: 12, fontWeight: '600' }, tabTextActive: { color: colors.text },
  tabCount: { color: colors.muted, fontSize: 10, backgroundColor: colors.surfaceSoft, overflow: 'hidden', borderRadius: 7, paddingHorizontal: 6, paddingVertical: 3 }, tabCountActive: { color: colors.sageDeep, backgroundColor: colors.sagePale },
  listContent: { paddingHorizontal: 20, paddingTop: 5, paddingBottom: 12, flexGrow: 1 },
  wordRow: { minHeight: 68, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: colors.border, paddingHorizontal: 4 },
  wordIndex: { width: 34, height: 34, borderRadius: 11, backgroundColor: colors.surfaceSoft, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  wordIndexText: { color: colors.muted, fontSize: 10, fontWeight: '700' }, wordInfo: { flex: 1, gap: 4 }, wordTerm: { color: colors.text, fontSize: 15, fontWeight: '600' }, wordMeta: { color: colors.muted, fontSize: 11 },
  statusDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#D9C8B4', marginRight: 13 }, statusDone: { backgroundColor: colors.sageDeep }, chevron: { color: '#AAB0AA', fontSize: 24, marginTop: -3 },
  emptyState: { flex: 1, minHeight: 250, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  emptyIcon: { width: 64, height: 64, borderRadius: 22, backgroundColor: colors.sagePale, alignItems: 'center', justifyContent: 'center', marginBottom: 16 }, emptyGlyph: { color: colors.sageDeep, fontSize: 27 },
  emptyTitle: { color: colors.text, fontSize: 16, fontWeight: '700', textAlign: 'center' }, emptyText: { color: colors.muted, fontSize: 12, lineHeight: 19, textAlign: 'center', marginTop: 8 },
  emptyAction: { backgroundColor: colors.text, borderRadius: 12, paddingHorizontal: 17, paddingVertical: 11, marginTop: 17 }, emptyActionText: { color: colors.white, fontSize: 12, fontWeight: '700' },
  bottomBar: { height: 64, borderTopWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingBottom: 5 },
  bottomItem: { alignItems: 'center', gap: 3, minWidth: 76 }, bottomIcon: { color: colors.sageDeep, fontSize: 19 }, bottomIconMuted: { color: '#AAB0AA', fontSize: 19 }, bottomActive: { color: colors.sageDeep, fontSize: 9, fontWeight: '700' }, bottomMuted: { color: colors.muted, fontSize: 9 },
  toast: { position: 'absolute', bottom: 76, alignSelf: 'center', backgroundColor: colors.text, borderRadius: 12, paddingHorizontal: 18, paddingVertical: 12 }, toastText: { color: colors.white, fontSize: 12, fontWeight: '600' },
  modalBackdrop: { flex: 1, backgroundColor: '#1E292466', justifyContent: 'center', padding: 24 }, modalCard: { backgroundColor: colors.background, borderRadius: 22, padding: 22 },
  modalEyebrow: { color: colors.sageDeep, fontSize: 9, fontWeight: '800', letterSpacing: 1.8 }, modalTitle: { color: colors.text, fontSize: 24, fontWeight: '700', marginTop: 7, marginBottom: 18 },
  field: { minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, color: colors.text, paddingHorizontal: 14, paddingVertical: 12, fontSize: 13, textAlignVertical: 'top' },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 16 }, cancelButton: { paddingHorizontal: 16, paddingVertical: 12 }, cancelText: { color: colors.muted, fontSize: 12, fontWeight: '700' }, primaryButton: { backgroundColor: colors.text, paddingHorizontal: 17, paddingVertical: 12, borderRadius: 11 }, primaryText: { color: colors.white, fontSize: 12, fontWeight: '700' },
  sheetBackdrop: { flex: 1, backgroundColor: '#1E292477', justifyContent: 'flex-end' }, sheet: { backgroundColor: colors.background, borderTopLeftRadius: 25, borderTopRightRadius: 25, paddingHorizontal: 22, paddingTop: 12, paddingBottom: 28, maxHeight: '88%' },
  sheetHandle: { width: 38, height: 4, borderRadius: 2, backgroundColor: '#D8D8CE', alignSelf: 'center', marginBottom: 22 }, detailTop: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 22 }, detailWord: { color: colors.text, fontSize: 29, fontWeight: '700', marginTop: 5 }, closeButton: { width: 34, height: 34, borderRadius: 12, backgroundColor: colors.surfaceSoft, alignItems: 'center', justifyContent: 'center' }, closeText: { color: colors.text, fontSize: 23, lineHeight: 25 },
  inputLabel: { color: colors.sageDeep, fontSize: 9, letterSpacing: 1.5, fontWeight: '800', marginBottom: 8, marginTop: 15 }, multiline: { minHeight: 78 }, helperText: { color: colors.muted, fontSize: 11, lineHeight: 17, marginTop: 14 }, saveDetailsButton: { backgroundColor: colors.text, borderRadius: 13, paddingVertical: 15, alignItems: 'center', marginTop: 18 }, saveDetailsText: { color: colors.white, fontSize: 13, fontWeight: '700' }, deleteButton: { alignItems: 'center', padding: 14, marginTop: 5 }, deleteText: { color: colors.danger, fontSize: 12, fontWeight: '700' }
});
