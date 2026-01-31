import React, { useState, useMemo, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TextInput,
    TouchableOpacity,
    Modal,
    ScrollView,
    Alert,
    Dimensions,
    ImageBackground,
    Switch
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { usePrayers } from '../context/PrayerContext';
import {
    Search, X, RotateCcw, Sliders,
    Check, Volume2, VolumeX, Play, BellRing, Mic,
    Square, Trash2, Music, Timer, ChevronRight
} from 'lucide-react-native';
import { timeToMinutes, formatTo12Hour } from '../utils/timeUtils';

const { width } = Dimensions.get('window');

const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
];

const AdminScreen = () => {
    const {
        prayerData,
        adhanEnabled,
        toggleAdhan,
        resetToDefaults,
        setAllPrayerData,
        scheduleAllNotifications,
        playGlobalAdhan,
        adhanDuration,
        updateAdhanDuration,
        customAdhanUri,
        selectedVoice,
        toggleVoiceSelection,
        isRecording,
        startRecording,
        stopRecording,
        resetAudioToDefault
    } = usePrayers();

    const [search, setSearch] = useState('');
    const [selectedMonth, setSelectedMonth] = useState(MONTHS[new Date().getMonth()]);
    const [advancedModalVisible, setAdvancedModalVisible] = useState(false);
    const [voiceModalVisible, setVoiceModalVisible] = useState(false);

    // Bulk Update State
    const [bulkPrayer, setBulkPrayer] = useState('fajr');
    const [bulkAction, setBulkAction] = useState('offset');
    const [bulkValue, setBulkValue] = useState('');

    const filteredData = useMemo(() => {
        return prayerData.filter(item => {
            const matchesSearch = item.month.toLowerCase().includes(search.toLowerCase()) ||
                item.date.toString().includes(search);
            const matchesMonth = item.month === selectedMonth;
            return search ? matchesSearch : matchesMonth;
        }).sort((a, b) => {
            const monthIdxA = MONTHS.indexOf(a.month);
            const monthIdxB = MONTHS.indexOf(b.month);
            if (monthIdxA !== monthIdxB) return monthIdxA - monthIdxB;
            return a.date - b.date;
        });
    }, [prayerData, search, selectedMonth]);

    const handleSyncAlarms = async () => {
        await scheduleAllNotifications();
        Alert.alert('Success', 'Alarms refreshed for next 7 days.');
    };

    const handleReset = () => {
        Alert.alert(
            'Reset',
            'Reset all data back to defaults?',
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Reset', style: 'destructive', onPress: resetToDefaults }
            ]
        );
    };

    const handleBulkApply = () => {
        Alert.alert(
            'Bulk Update',
            `Update ${bulkPrayer.toUpperCase()} for ALL entries?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Apply',
                    style: 'destructive',
                    onPress: async () => {
                        const newData = prayerData.map(item => {
                            const newItem = { ...item };
                            if (bulkAction === 'set') {
                                newItem[bulkPrayer] = bulkValue;
                            } else {
                                const currentMins = timeToMinutes(item[bulkPrayer], bulkPrayer);
                                if (currentMins !== -1) {
                                    const offset = parseInt(bulkValue) || 0;
                                    newItem[bulkPrayer] = formatTo12Hour(currentMins + offset);
                                }
                            }
                            return newItem;
                        });
                        await setAllPrayerData(newData);
                        await scheduleAllNotifications();
                        setAdvancedModalVisible(false);
                    }
                }
            ]
        );
    };

    const handleAdhanVoiceTest = () => {
        playGlobalAdhan(true);
    };

    const renderMonthItem = ({ item }) => (
        <TouchableOpacity
            style={[styles.monthTab, selectedMonth === item && styles.activeMonthTab]}
            onPress={() => {
                setSelectedMonth(item);
                setSearch('');
            }}
        >
            <Text style={[styles.monthTabText, selectedMonth === item && styles.activeMonthTabText]}>
                {item}
            </Text>
        </TouchableOpacity>
    );

    const TableHeader = () => (
        <View style={styles.tableHeader}>
            <Text style={[styles.colHeader, styles.colDate]}>Date</Text>
            <Text style={styles.colHeader}>Faj</Text>
            <Text style={styles.colHeader}>Dhu</Text>
            <Text style={styles.colHeader}>Asr</Text>
            <Text style={styles.colHeader}>Mag</Text>
            <Text style={styles.colHeader}>Ish</Text>
        </View>
    );

    const renderTableRow = ({ item, index }) => {
        const isEven = index % 2 === 0;
        return (
            <View style={[styles.tableRow, !isEven && styles.tableRowOdd]}>
                <View style={[styles.cell, styles.colDate]}>
                    <Text style={styles.cellDateText}>{item.date}</Text>
                    <Text style={styles.cellMonthText}>{item.month.substring(0, 3)}</Text>
                </View>
                <Text style={styles.cellText}>{item.fajr || '-'}</Text>
                <Text style={styles.cellText}>{item.dhuhr || '-'}</Text>
                <Text style={styles.cellText}>{item.asr || '-'}</Text>
                <Text style={styles.cellText}>{item.maghrib || '-'}</Text>
                <Text style={styles.cellText}>{item.isha || '-'}</Text>
            </View>
        );
    };

    return (
        <View style={styles.container}>
            <SafeAreaView style={styles.safeArea}>
                <View style={styles.header}>
                    <View>
                        <Text style={styles.title}>Settings</Text>
                    </View>
                    <View style={styles.headerBtns}>
                        <TouchableOpacity onPress={handleSyncAlarms} style={styles.iconBtn}>
                            <BellRing size={20} color="#FFD700" />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={handleReset} style={styles.iconBtn}>
                            <RotateCcw size={22} color="rgba(255, 255, 255, 0.7)" />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => setAdvancedModalVisible(true)} style={styles.iconBtn}>
                            <Sliders size={22} color="rgba(255, 255, 255, 0.7)" />
                        </TouchableOpacity>
                    </View>
                </View>

                <View style={styles.voiceSettingsTrigger}>
                    <TouchableOpacity
                        style={styles.adhanSettingsCard}
                        activeOpacity={0.8}
                        onPress={() => setVoiceModalVisible(true)}
                    >
                        <BlurView intensity={70} tint="dark" style={StyleSheet.absoluteFill} />
                        <View style={styles.adhanInfo}>
                            <View style={[styles.iconCircle, adhanEnabled && styles.iconCircleActive]}>
                                {adhanEnabled ? <Volume2 size={24} color="#000" /> : <VolumeX size={24} color="#FFF" />}
                            </View>
                            <View style={{ marginLeft: 15 }}>
                                <Text style={styles.adhanTitleText}>Adhan & Voice Settings</Text>
                                <Text style={styles.adhanSubtitle}>
                                    {selectedVoice === 'custom' ? 'Personalized Voice' : 'Makkah Master'} • {adhanDuration}s
                                </Text>
                            </View>
                        </View>
                        <ChevronRight size={20} color="rgba(255, 255, 255, 0.5)" />
                    </TouchableOpacity>
                </View>

                <View style={styles.searchWrapper}>
                    <BlurView intensity={90} tint="dark" style={styles.searchBar}>
                        <Search size={18} color="rgba(255, 255, 255, 0.7)" />
                        <TextInput
                            style={styles.searchInput}
                            placeholder="Search specific date..."
                            placeholderTextColor="rgba(255, 255, 255, 0.5)"
                            value={search}
                            onChangeText={setSearch}
                        />
                        {search ? (
                            <TouchableOpacity onPress={() => setSearch('')}>
                                <X size={18} color="rgba(255, 255, 255, 0.7)" />
                            </TouchableOpacity>
                        ) : null}
                    </BlurView>
                </View>

                {!search && (
                    <View style={styles.monthsContainer}>
                        <FlatList
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            data={MONTHS}
                            renderItem={renderMonthItem}
                            keyExtractor={item => item}
                            contentContainerStyle={styles.monthsList}
                        />
                    </View>
                )}

                <View style={styles.tableContainer}>
                    <TableHeader />
                    <FlatList
                        data={filteredData}
                        renderItem={renderTableRow}
                        keyExtractor={(item, index) => `${item.month}-${item.date}-${index}`}
                        contentContainerStyle={styles.listContent}
                        ListEmptyComponent={
                            <View style={styles.emptyState}>
                                <Text style={styles.emptyText}>No data found.</Text>
                            </View>
                        }
                    />
                </View>
            </SafeAreaView>

            {/* Adhan Voice Settings Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={voiceModalVisible}
                onRequestClose={() => setVoiceModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.advancedModal}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Adhan Voice Settings</Text>
                            <TouchableOpacity onPress={() => setVoiceModalVisible(false)} style={styles.closeBtn}>
                                <X color="#FFF" size={24} />
                            </TouchableOpacity>
                        </View>

                        <View style={{ flexShrink: 1 }}>
                            <ScrollView
                                contentContainerStyle={{ paddingBottom: 20 }}
                                showsVerticalScrollIndicator={true}
                            >
                                <View style={styles.settingSection}>
                                    <View style={styles.settingRow}>
                                        <View>
                                            <Text style={styles.settingLabel}>Enable Adhan</Text>
                                            <Text style={styles.settingSubLabel}>Play sound at prayer times</Text>
                                        </View>
                                        <Switch
                                            value={adhanEnabled}
                                            onValueChange={toggleAdhan}
                                            trackColor={{ false: '#3E3E3E', true: '#FFD700' }}
                                        />
                                    </View>
                                </View>

                                <View style={styles.settingSection}>
                                    <Text style={styles.sectionTitle}>Recording & Selection</Text>
                                    <TouchableOpacity
                                        style={styles.voiceOptionCard}
                                        onPress={() => toggleVoiceSelection('standard')}
                                    >
                                        <Music size={20} color={selectedVoice === 'standard' ? "#FFD700" : "#FFF"} />
                                        <Text style={[styles.voiceOptionText, selectedVoice === 'standard' && styles.activeVoiceText]}>Standard: Makkah Master</Text>
                                        {selectedVoice === 'standard' && <Check size={18} color="#FFD700" />}
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={styles.voiceOptionCard}
                                        onPress={() => {
                                            if (customAdhanUri) {
                                                toggleVoiceSelection('custom');
                                            } else {
                                                Alert.alert("No Recording", "Please record a voice first to select this option.");
                                            }
                                        }}
                                    >
                                        <Mic size={20} color={selectedVoice === 'custom' ? "#FFD700" : "#FFF"} />
                                        <Text style={[styles.voiceOptionText, selectedVoice === 'custom' && styles.activeVoiceText]}>
                                            {customAdhanUri ? 'Recorded: Personal Adhan' : 'No Recording Found'}
                                        </Text>
                                        {selectedVoice === 'custom' && <Check size={18} color="#FFD700" />}
                                    </TouchableOpacity>

                                    <View style={styles.recordingControls}>
                                        {!isRecording ? (
                                            <TouchableOpacity style={styles.recordBtn} onPress={startRecording}>
                                                <Mic size={20} color="#000" />
                                                <Text style={styles.recordBtnText}>Record Yours</Text>
                                            </TouchableOpacity>
                                        ) : (
                                            <TouchableOpacity style={[styles.recordBtn, styles.recordingActive]} onPress={stopRecording}>
                                                <Square size={20} color="#FFF" fill="#FFF" />
                                                <Text style={styles.recordBtnTextActive}>Stop Recording</Text>
                                            </TouchableOpacity>
                                        )}
                                        {customAdhanUri && (
                                            <TouchableOpacity style={styles.deleteBtn} onPress={resetAudioToDefault}>
                                                <Trash2 size={20} color="#FF4444" />
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                </View>

                                <View style={styles.settingSection}>
                                    <Text style={styles.sectionTitle}>Timing & Playback</Text>
                                    <View style={styles.durationControl}>
                                        <Timer size={20} color="rgba(255, 255, 255, 0.6)" />
                                        <Text style={styles.durationLabel}>Duration (seconds)</Text>
                                        <View style={styles.durationInputWrapper}>
                                            <TouchableOpacity onPress={() => updateAdhanDuration(Math.max(5, adhanDuration - 5))} style={styles.stepBtn}>
                                                <Text style={styles.stepBtnText}>-</Text>
                                            </TouchableOpacity>
                                            <Text style={styles.durationValue}>{adhanDuration}s</Text>
                                            <TouchableOpacity onPress={() => updateAdhanDuration(Math.min(60, adhanDuration + 5))} style={styles.stepBtn}>
                                                <Text style={styles.stepBtnText}>+</Text>
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                    <TouchableOpacity style={styles.masterTestBtn} onPress={handleAdhanVoiceTest}>
                                        <Play size={22} color="#000" fill="#000" />
                                        <Text style={styles.masterTestBtnText}>Test Playing Voice</Text>
                                    </TouchableOpacity>
                                </View>
                            </ScrollView>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Advanced Tools Modal */}
            <Modal
                animationType="fade"
                transparent={true}
                visible={advancedModalVisible}
                onRequestClose={() => setAdvancedModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.advancedModal}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Advanced Tools</Text>
                            <TouchableOpacity onPress={() => setAdvancedModalVisible(false)} style={styles.closeBtn}>
                                <X color="#FFF" size={24} />
                            </TouchableOpacity>
                        </View>
                        <View style={{ flexShrink: 1 }}>
                            <ScrollView
                                contentContainerStyle={{ paddingBottom: 20 }}
                                showsVerticalScrollIndicator={true}
                            >
                                <Text style={styles.sectionTitle}>Bulk Update Times</Text>
                                <View style={styles.bulkRow}>
                                    <Text style={styles.bulkLabel}>Prayer</Text>
                                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bulkPicky}>
                                        {['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].map(p => (
                                            <TouchableOpacity
                                                key={p}
                                                style={[styles.miniTab, bulkPrayer === p && styles.miniTabActive]}
                                                onPress={() => setBulkPrayer(p)}
                                            >
                                                <Text style={[styles.miniTabText, bulkPrayer === p && styles.miniTabTextActive]}>{p.toUpperCase()}</Text>
                                            </TouchableOpacity>
                                        ))}
                                    </ScrollView>
                                </View>
                                <View style={styles.bulkRow}>
                                    <Text style={styles.bulkLabel}>Action</Text>
                                    <View style={styles.actionToggle}>
                                        <TouchableOpacity
                                            style={[styles.toggleBtn, bulkAction === 'offset' && styles.toggleBtnActive]}
                                            onPress={() => setBulkAction('offset')}
                                        >
                                            <Text style={[styles.toggleText, bulkAction === 'offset' && styles.toggleTextActive]}>Offset (+/- mins)</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={[styles.toggleBtn, bulkAction === 'set' && styles.toggleBtnActive]}
                                            onPress={() => setBulkAction('set')}
                                        >
                                            <Text style={[styles.toggleText, bulkAction === 'set' && styles.toggleTextActive]}>Set Fixed Time</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                                <View style={styles.bulkRow}>
                                    <Text style={styles.bulkLabel}>Value</Text>
                                    <TextInput
                                        style={styles.bulkInput}
                                        value={bulkValue}
                                        onChangeText={setBulkValue}
                                        placeholder={bulkAction === 'set' ? 'e.g. 7:15 PM' : 'e.g. 2 or -5'}
                                        placeholderTextColor="rgba(255, 255, 255, 0.3)"
                                    />
                                </View>
                                <TouchableOpacity style={styles.applyBtn} onPress={handleBulkApply}>
                                    <Check size={20} color="#000" />
                                    <Text style={styles.applyBtnText}>Apply to All Months</Text>
                                </TouchableOpacity>
                            </ScrollView>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#121212' },
    safeArea: { flex: 1 },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 10,
        marginBottom: 20
    },
    welcomeText: { color: 'rgba(255, 255, 255, 0.6)', fontSize: 14 },
    title: { color: '#FFF', fontSize: 32, fontWeight: '800' },
    headerBtns: { flexDirection: 'row', gap: 10 },
    iconBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        justifyContent: 'center',
        alignItems: 'center'
    },
    voiceSettingsTrigger: {
        paddingHorizontal: 20,
        marginBottom: 20,
    },
    adhanSettingsCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
        borderRadius: 24,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
        backgroundColor: 'rgba(0, 0, 0, 0.3)',
    },
    adhanInfo: { flexDirection: 'row', alignItems: 'center' },
    iconCircle: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    iconCircleActive: {
        backgroundColor: '#FFD700',
    },
    adhanTitleText: { color: '#FFF', fontSize: 17, fontWeight: '700' },
    adhanSubtitle: { color: 'rgba(255, 255, 255, 0.5)', fontSize: 13, marginTop: 2 },
    searchWrapper: { paddingHorizontal: 20, marginBottom: 15 },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 15,
        height: 50,
        borderRadius: 25,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
        backgroundColor: 'rgba(0,0,0,0.3)'
    },
    searchInput: { flex: 1, color: '#FFF', marginLeft: 10, fontSize: 16 },
    monthsContainer: { marginBottom: 10 },
    monthsList: { paddingHorizontal: 15 },
    monthTab: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 16,
        marginHorizontal: 4,
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)'
    },
    activeMonthTab: { backgroundColor: '#FFD700', borderColor: '#FFD700' },
    monthTabText: { color: 'rgba(255, 255, 255, 0.6)', fontWeight: '600', fontSize: 13 },
    activeMonthTabText: { color: '#000', fontWeight: 'bold' },

    // Table Styles
    tableContainer: {
        flex: 1,
        marginHorizontal: 15,
        backgroundColor: 'rgba(0,0,0,0.4)',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        overflow: 'hidden',
        marginTop: 10
    },
    tableHeader: {
        flexDirection: 'row',
        backgroundColor: 'rgba(255,255,255,0.1)',
        paddingVertical: 12,
        paddingHorizontal: 10,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.1)'
    },
    colHeader: {
        flex: 1,
        color: '#FFD700',
        fontSize: 13,
        fontWeight: 'bold',
        textAlign: 'center'
    },
    colDate: { flex: 0.8, alignItems: 'center' },
    listContent: { paddingBottom: 20 },
    tableRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 10,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.05)'
    },
    tableRowOdd: {
        backgroundColor: 'rgba(255,255,255,0.03)'
    },
    cell: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    cellText: {
        flex: 1,
        color: '#FFF',
        fontSize: 13,
        textAlign: 'center'
    },
    cellDateText: {
        color: '#FFF',
        fontWeight: 'bold',
        fontSize: 14,
        textAlign: 'center'
    },
    cellMonthText: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 10,
        textAlign: 'center',
        textTransform: 'uppercase'
    },

    emptyState: { alignItems: 'center', marginTop: 50 },
    emptyText: { color: 'rgba(255, 255, 255, 0.5)' },

    // Modal Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20
    },
    advancedModal: {
        width: '100%',
        maxHeight: '80%',
        backgroundColor: '#1A1A1A',
        borderRadius: 30,
        padding: 20,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
    },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    modalTitle: { color: '#FFF', fontSize: 22, fontWeight: '700' },
    closeBtn: { padding: 5 },
    sectionTitle: { color: '#FFD700', fontSize: 18, fontWeight: '700', marginBottom: 15, marginTop: 10 },

    // Settings & Controls
    settingSection: { marginBottom: 25 },
    settingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
    settingLabel: { color: '#FFF', fontSize: 16, fontWeight: '600' },
    settingSubLabel: { color: 'rgba(255, 255, 255, 0.5)', fontSize: 12 },

    // Voice Selection
    voiceOptionCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 15,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        borderRadius: 15,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.05)'
    },
    voiceOptionText: { color: '#FFF', fontSize: 15, marginLeft: 10, flex: 1 },
    activeVoiceText: { color: '#FFD700', fontWeight: 'bold' },
    recordingControls: { flexDirection: 'row', gap: 10, marginTop: 5 },
    recordBtn: {
        flex: 1,
        height: 45,
        backgroundColor: '#FFD700',
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8
    },
    recordingActive: { backgroundColor: '#FF4444' },
    recordBtnText: { color: '#000', fontWeight: '700' },
    recordBtnTextActive: { color: '#FFF', fontWeight: '700' },
    deleteBtn: {
        width: 45,
        height: 45,
        backgroundColor: 'rgba(255,68,68,0.1)',
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,68,68,0.3)'
    },

    // Duration
    durationControl: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        padding: 15,
        borderRadius: 15,
        marginBottom: 15
    },
    durationLabel: { color: 'rgba(255, 255, 255, 0.7)', flex: 1, marginLeft: 10 },
    durationInputWrapper: { flexDirection: 'row', alignItems: 'center', gap: 15 },
    stepBtn: { width: 30, height: 30, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
    stepBtnText: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
    durationValue: { color: '#FFD700', fontSize: 18, fontWeight: 'bold', width: 40, textAlign: 'center' },

    masterTestBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        backgroundColor: '#FFF',
        padding: 16,
        borderRadius: 16,
        marginTop: 5
    },
    masterTestBtnText: { color: '#000', fontWeight: 'bold', fontSize: 16 },

    // Bulk Tools
    bulkRow: { marginBottom: 20 },
    bulkLabel: { color: 'rgba(255, 255, 255, 0.5)', marginBottom: 8, fontSize: 12, textTransform: 'uppercase', letterSpacing: 1 },
    bulkPicky: { flexDirection: 'row' },
    miniTab: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: 8,
        marginRight: 8
    },
    miniTabActive: { backgroundColor: '#FFD700' },
    miniTabText: { color: 'rgba(255, 255, 255, 0.6)', fontSize: 12 },
    miniTabTextActive: { color: '#000', fontWeight: 'bold' },
    actionToggle: { flexDirection: 'row', backgroundColor: 'rgba(255, 255, 255, 0.1)', borderRadius: 10, padding: 4 },
    toggleBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
    toggleBtnActive: { backgroundColor: '#333' },
    toggleText: { color: 'rgba(255, 255, 255, 0.5)', fontSize: 12 },
    toggleTextActive: { color: '#FFF', fontWeight: '600' },
    bulkInput: {
        backgroundColor: 'rgba(0, 0, 0, 0.3)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: 12,
        padding: 15,
        color: '#FFF',
        fontSize: 16
    },
    applyBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: '#FFD700',
        padding: 16,
        borderRadius: 16,
        marginTop: 10
    },
    applyBtnText: { color: '#000', fontWeight: 'bold', fontSize: 16 }
});

export default AdminScreen;
