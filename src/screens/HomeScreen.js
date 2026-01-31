import React, { useState } from 'react';
import { View, Text, StyleSheet, ImageBackground, ScrollView, TouchableOpacity, Platform, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { usePrayers } from '../context/PrayerContext';
import { Sun, Sunrise, Sunset, Moon, Cloud, Calendar } from 'lucide-react-native';
import { format } from 'date-fns';
import DateTimePicker from '@react-native-community/datetimepicker';
import { timeToMinutes } from '../utils/timeUtils';

const { width } = Dimensions.get('window');

const PrayerRow = ({ name, time, icon: Icon, active }) => (
    <View style={[styles.prayerRow, active && styles.activeRow]}>
        <View style={styles.prayerInfo}>
            <Icon size={24} color={active ? '#FFD700' : '#FFF'} strokeWidth={1.5} />
            <Text style={[styles.prayerName, active && styles.activeText]}>{name}</Text>
        </View>
        <Text style={[styles.prayerTime, active && styles.activeText]}>{time}</Text>
    </View>
);

const HomeScreen = () => {
    const { prayerData, loading } = usePrayers();
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [showPicker, setShowPicker] = useState(false);

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <Text style={styles.loadingText}>Loading...</Text>
            </View>
        );
    }

    const currentMonth = format(selectedDate, 'MMMM');
    const currentDate = selectedDate.getDate();

    const displayData = prayerData.find(
        p => p.month === currentMonth && p.date === currentDate
    ) || {
        fajr: '',
        sunrise: '',
        dhuhr: '',
        asr: '',
        maghrib: '',
        isha: ''
    };

    const getNextPrayerName = () => {
        const now = new Date();
        const todayStr = format(now, 'yyyy-MM-dd');
        const selectedStr = format(selectedDate, 'yyyy-MM-dd');

        // Only highlight if viewing today
        if (todayStr !== selectedStr) return null;

        const currentMinutes = now.getHours() * 60 + now.getMinutes();

        const prayers = [
            { name: 'Fajr', val: timeToMinutes(displayData.fajr, 'Fajr') },
            { name: 'Dhuhr', val: timeToMinutes(displayData.dhuhr, 'Dhuhr') },
            { name: 'Asr', val: timeToMinutes(displayData.asr, 'Asr') },
            { name: 'Maghrib', val: timeToMinutes(displayData.maghrib, 'Maghrib') },
            { name: 'Isha', val: timeToMinutes(displayData.isha, 'Isha') },
        ];

        for (let prayer of prayers) {
            if (prayer.val > currentMinutes) return prayer.name;
        }
        return 'Fajr'; // Next is Fajr tomorrow
    };

    const nextPrayerName = getNextPrayerName();

    const onDateChange = (event, date) => {
        setShowPicker(Platform.OS === 'ios');
        if (date) setSelectedDate(date);
    };

    return (
        <ImageBackground
            source={require('../../assets/background1.png')}
            style={styles.container}
        >
            <SafeAreaView style={styles.safeArea}>
                <ScrollView contentContainerStyle={styles.scrollContent}>
                    <View style={styles.header}>
                        <Text style={styles.location}>ميقات الصلاة</Text>

                        <TouchableOpacity
                            style={styles.dateSelector}
                            onPress={() => setShowPicker(true)}
                        >
                            <Calendar size={20} color="#FFD700" />
                            <Text style={styles.dateText}>{format(selectedDate, 'EEEE, do MMMM')}</Text>
                        </TouchableOpacity>
                    </View>

                    {showPicker && (
                        <DateTimePicker
                            value={selectedDate}
                            mode="date"
                            display="default"
                            onChange={onDateChange}
                        />
                    )}

                    <BlurView intensity={70} tint="dark" style={styles.blurCard}>
                        <PrayerRow name="Fajr" time={displayData.fajr} icon={Cloud} active={nextPrayerName === 'Fajr'} />
                        <PrayerRow name="Sunrise" time={displayData.sunrise} icon={Sunrise} />
                        <PrayerRow name="Dhuhr" time={displayData.dhuhr} icon={Sun} active={nextPrayerName === 'Dhuhr'} />
                        <PrayerRow name="Asr" time={displayData.asr} icon={Sun} active={nextPrayerName === 'Asr'} />
                        <PrayerRow name="Maghrib" time={displayData.maghrib} icon={Sunset} active={nextPrayerName === 'Maghrib'} />
                        <PrayerRow name="Isha" time={displayData.isha} icon={Moon} active={nextPrayerName === 'Isha'} />
                    </BlurView>

                    <View style={styles.footer}>
                        <Text style={styles.footerText}>"إِنَّ الصَّلاَةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَوْقُوتًا"</Text>
                    </View>
                </ScrollView>
            </SafeAreaView>
        </ImageBackground>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    safeArea: {
        flex: 1,
    },
    scrollContent: {
        padding: 20,
        paddingTop: 40,
        paddingBottom: 120,
    },
    header: {
        alignItems: 'center',
        marginBottom: 30,
    },
    location: {
        fontSize: 32,
        fontWeight: '700',
        color: '#FFF',
        letterSpacing: 1,
        marginBottom: 15,
    },
    dateSelector: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(20, 35, 32, 0.85)',
        paddingHorizontal: 22,
        paddingVertical: 12,
        borderRadius: 25,
        borderWidth: 1,
        borderColor: 'rgba(255, 215, 0, 0.25)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.5,
        shadowRadius: 12,
        elevation: 8,
    },
    dateText: {
        fontSize: 18,
        color: '#FFF',
        marginLeft: 10,
        fontWeight: '600',
    },
    blurCard: {
        borderRadius: 25,
        overflow: 'hidden',
        padding: 20,
        borderWidth: 1.5,
        borderColor: 'rgba(255, 255, 255, 0.15)',
        backgroundColor: 'rgba(0, 0, 0, 0.2)', // Semi-solid base for the blur
    },
    prayerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 18,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.05)',
    },
    activeRow: {
        backgroundColor: 'rgba(255, 215, 0, 0.15)',
        marginHorizontal: -10,
        paddingHorizontal: 10,
        borderRadius: 15,
        borderBottomWidth: 0,
    },
    prayerInfo: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    prayerName: {
        fontSize: 19,
        color: '#FFF',
        marginLeft: 15,
        fontWeight: '500',
    },
    prayerTime: {
        fontSize: 19,
        color: '#FFF',
        fontWeight: '600',
    },
    activeText: {
        color: '#FFD700',
        fontWeight: '700',
    },
    loadingContainer: {
        flex: 1,
        backgroundColor: '#001a1a',
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        color: '#FFF',
        fontSize: 18,
    },
    footer: {
        marginTop: 60,
        alignItems: 'center',
    },
    footerText: {
        fontStyle: 'italic',
        color: 'rgba(255, 255, 255, 0.5)',
        textAlign: 'center',
    }
});

export default HomeScreen;
