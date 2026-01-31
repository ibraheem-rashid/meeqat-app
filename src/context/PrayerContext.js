import React, { createContext, useState, useEffect, useContext, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { prayerTimes as defaultPrayerTimes } from '../../data';
import * as Notifications from 'expo-notifications';
import { Platform, Vibration, AppState } from 'react-native';
import { format, addDays } from 'date-fns';
import { Audio } from 'expo-av';

const PrayerContext = createContext();
const CHANNEL_ID_NATIVE = "meeqat_chan_native";
const CHANNEL_ID_SILENT = "meeqat_chan_silent";

// Configure local notification behavior
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: false, // We handle sound via Channel (Native) or JS (Custom)
        shouldSetBadge: true,
        priority: Notifications.AndroidImportance.MAX,
    }),
});

export const PrayerProvider = ({ children }) => {
    const [prayerData, setPrayerData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [adhanEnabled, setAdhanEnabled] = useState(true);
    const [adhanDuration, setAdhanDuration] = useState(15);
    const [customAdhanUri, setCustomAdhanUri] = useState(null);
    const [selectedVoice, setSelectedVoice] = useState('standard'); // 'standard' | 'custom'
    const [isRecording, setIsRecording] = useState(false);

    const soundInstance = useRef(null);
    const heartbeatInstance = useRef(null);
    const recordingRef = useRef(null);
    const prayerTimeoutRef = useRef(null);

    useEffect(() => {
        const init = async () => {
            console.log("[SYSTEM] Meeqat Engine: ONLINE");
            await setupNotifications();
            await loadData();
            await activatePersistentBridge();
        };
        init();

        const subscription = Notifications.addNotificationReceivedListener(notification => {
            const data = notification.request.content.data;
            if (data?.type === 'adhan' && adhanEnabled) {
                console.log("[ALARM] Triggering Adhan Voice... (State: " + AppState.currentState + ")");
                triggerAdhanVoice();
            }
        });

        const stateSub = AppState.addEventListener('change', (nextState) => {
            if (nextState === 'active') {
                activatePersistentBridge();
            }
        });

        return () => {
            subscription.remove();
            stateSub.remove();
            if (soundInstance.current) soundInstance.current.unloadAsync();
            if (heartbeatInstance.current) heartbeatInstance.current.unloadAsync();
        };
    }, [adhanEnabled, customAdhanUri, adhanDuration]);

    useEffect(() => {
        if (prayerData.length > 0 && adhanEnabled) {
            scheduleNextAdhanTimer();
        }
        return () => {
            if (prayerTimeoutRef.current) clearTimeout(prayerTimeoutRef.current);
        };
    }, [prayerData, adhanEnabled]);

    const activatePersistentBridge = async () => {
        try {
            await Audio.setAudioModeAsync({
                staysActiveInBackground: true,
                playsInSilentModeIOS: true,
                shouldDuckAndroid: false,
                interruptionModeIOS: 1,
                interruptionModeAndroid: 1,
            });

            if (heartbeatInstance.current) await heartbeatInstance.current.unloadAsync();

            const { sound } = await Audio.Sound.createAsync(
                require('../../assets/audio/adhan.mp3'),
                { shouldPlay: true, isLooping: true, volume: 0.0 }
            );
            heartbeatInstance.current = sound;
            console.log("[BRIDGE] Persistent Hardware Connection: ESTABLISHED.");
        } catch (e) {
            console.log("[BRIDGE] Connection Delay...");
        }
    };

    const triggerAdhanVoice = async (isTest = false) => {
        if (!isTest) Vibration.vibrate([0, 1000, 500, 1000]);

        // If Standard voice is selected AND it's not a test, 
        // rely on the Native Notification Channel sound. Don't play double audio.
        if (!isTest && selectedVoice === 'standard') {
            console.log("[AUDIO] Standard Voice selected. Leaving playback to Native Notification.");
            return;
        }

        try {
            if (heartbeatInstance.current) await heartbeatInstance.current.stopAsync();
            if (soundInstance.current) await soundInstance.current.unloadAsync();

            const audioSource = (selectedVoice === 'custom' && customAdhanUri)
                ? { uri: customAdhanUri }
                : require('../../assets/audio/adhan.mp3');

            const { sound } = await Audio.Sound.createAsync(
                audioSource,
                { shouldPlay: true, volume: 1.0 }
            );
            soundInstance.current = sound;

            setTimeout(async () => {
                if (soundInstance.current) {
                    await soundInstance.current.unloadAsync();
                    soundInstance.current = null;
                }
                if (!isTest) activatePersistentBridge();
            }, adhanDuration * 1000);
        } catch (e) {
            if (!isTest) activatePersistentBridge();
        }
    };

    const startRecording = async () => {
        try {
            await Audio.requestPermissionsAsync();
            await Audio.setAudioModeAsync({
                allowsRecordingIOS: true,
                playsInSilentModeIOS: true,
            });

            const { recording } = await Audio.Recording.createAsync(
                Audio.RecordingOptionsPresets.HIGH_QUALITY
            );
            recordingRef.current = recording;
            setIsRecording(true);
        } catch (err) {
            console.error('Failed to start recording', err);
        }
    };

    const stopRecording = async () => {
        setIsRecording(false);
        try {
            await recordingRef.current.stopAndUnloadAsync();
            const uri = recordingRef.current.getURI();
            setCustomAdhanUri(uri);
            setSelectedVoice('custom'); // Auto-select new recording
            await AsyncStorage.setItem('custom_adhan_uri', uri);
            await AsyncStorage.setItem('selected_voice', 'custom');
            recordingRef.current = null;
        } catch (err) {
            console.error('Failed to stop recording', err);
        }
    };

    const resetAudioToDefault = async () => {
        setCustomAdhanUri(null);
        setSelectedVoice('standard');
        await AsyncStorage.removeItem('custom_adhan_uri');
        await AsyncStorage.setItem('selected_voice', 'standard');
    };

    const loadData = async () => {
        try {
            const storedData = await AsyncStorage.getItem('prayer_times');
            let dataToUse = defaultPrayerTimes;
            if (storedData) {
                const parsed = JSON.parse(storedData);
                if (parsed?.length > 0) dataToUse = parsed;
            }
            setPrayerData(dataToUse);

            const adhanStored = await AsyncStorage.getItem('adhan_enabled');
            if (adhanStored !== null) setAdhanEnabled(JSON.parse(adhanStored));

            const durationStored = await AsyncStorage.getItem('adhan_duration');
            if (durationStored !== null) setAdhanDuration(JSON.parse(durationStored));

            const uriStored = await AsyncStorage.getItem('custom_adhan_uri');
            if (uriStored !== null) setCustomAdhanUri(uriStored);

            const voiceStored = await AsyncStorage.getItem('selected_voice');
            if (voiceStored !== null) setSelectedVoice(voiceStored);

            setTimeout(() => {
                scheduleAllNotifications(dataToUse);
            }, 1000);
        } catch (e) {
            setPrayerData(defaultPrayerTimes);
        } finally {
            setLoading(false);
        }
    };

    const setupNotifications = async () => {
        try {
            const { status } = await Notifications.requestPermissionsAsync();
            if (status !== 'granted') return;
            if (status !== 'granted') return;
            if (Platform.OS === 'android') {
                // Native Channel: Plays bundled 'adhan.mp3'
                await Notifications.setNotificationChannelAsync(CHANNEL_ID_NATIVE, {
                    name: 'Meeqat Standard Voice',
                    importance: Notifications.AndroidImportance.MAX,
                    sound: 'adhan.mp3', // Matches asset in app.json
                    vibrationPattern: [0, 1000, 500, 1000],
                    bypassDnd: true,
                });

                // Silent Channel: No sound (JS plays custom recording)
                await Notifications.setNotificationChannelAsync(CHANNEL_ID_SILENT, {
                    name: 'Meeqat Custom Voice',
                    importance: Notifications.AndroidImportance.MAX,
                    sound: null, // SILENT
                    vibrationPattern: [0, 1000, 500, 1000],
                    bypassDnd: true,
                });
            }
        } catch (e) { }
    };

    const scheduleAllNotifications = async (passedData = null) => {
        const data = passedData || prayerData;
        try {
            await Notifications.cancelAllScheduledNotificationsAsync();
            if (!adhanEnabled || !data || data.length === 0) return;

            const now = new Date();
            let count = 0;
            const prayers = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

            // Select channel based on Voice Setting
            const activeChannelId = (selectedVoice === 'standard') ? CHANNEL_ID_NATIVE : CHANNEL_ID_SILENT;

            for (let i = 0; i < 7; i++) {
                const day = addDays(now, i);
                const dayData = data.find(p => p.month === format(day, 'MMMM') && p.date === day.getDate());

                if (dayData) {
                    for (const pName of prayers) {
                        const pDate = parsePrayerTime(dayData[pName], pName, day);
                        if (pDate && pDate.getTime() > now.getTime() + 2000) {
                            await Notifications.scheduleNotificationAsync({
                                content: {
                                    title: `${pName.toUpperCase()} PRAYER`,
                                    body: `It is time for ${pName}.`,
                                    data: { type: 'adhan' },
                                    android: {
                                        channelId: activeChannelId, // Dynamic Channel
                                        priority: 'max'
                                    },
                                },
                                trigger: { type: 'date', date: pDate },
                            });
                            count++;
                        }
                    }
                }
            }
            console.log(`[SYNC] SUCCESS: ${count} Alarms System-Ready.`);
            scheduleNextAdhanTimer(data);
        } catch (e) {
            console.log("[SYNC] Syncing Error...");
        }
    };

    const scheduleNextAdhanTimer = (data = prayerData) => {
        if (prayerTimeoutRef.current) clearTimeout(prayerTimeoutRef.current);
        if (!adhanEnabled || !data || data.length === 0) return;

        const now = new Date();
        const prayers = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
        let nextPrayerTime = null;
        let nextPrayerName = '';

        // Find the very next prayer
        for (let i = 0; i < 2; i++) { // Check today and tomorrow
            const day = addDays(now, i);
            const dayData = data.find(p => p.month === format(day, 'MMMM') && p.date === day.getDate());
            if (dayData) {
                for (const pName of prayers) {
                    const pDate = parsePrayerTime(dayData[pName], pName, day);
                    // Check if prayer is in the future OR within the last 60 seconds (Grace Period for late wake-up)
                    if (pDate && pDate.getTime() > now.getTime() - 60000) {
                        nextPrayerTime = pDate;
                        nextPrayerName = pName;
                        break;
                    }
                }
            }
            if (nextPrayerTime) break;
        }

        if (nextPrayerTime) {
            const delay = nextPrayerTime.getTime() - now.getTime();

            // If prayer is far away (> 2 minutes), just check again in 1 minute.
            // If prayer is close (< 2 minutes), check every 15 seconds to be precise.
            // If prayer is VERY close (< 30 seconds), set the exact trigger.

            if (delay > 60000) { // More than 1 minute away
                // Relaxed checking
                const recheckInterval = delay > 300000 ? 60000 : 15000;
                console.log(`[TIMER] Next prayer (${nextPrayerName}) is in ${(delay / 1000 / 60).toFixed(2)} mins. Checking again in ${recheckInterval / 1000}s.`);
                prayerTimeoutRef.current = setTimeout(() => scheduleNextAdhanTimer(data), recheckInterval);
            } else {
                // HOT LOOP: Less than 60s away
                // Check every 1 SECOND to force the thread to stay awake and hit the mark precisely.
                if (delay <= 0) {
                    console.log(`[TIMER] FIRING NOW! (${delay}ms delta)`);
                    triggerAdhanVoice();
                    setTimeout(() => scheduleNextAdhanTimer(data), 60000);
                } else {
                    console.log(`[TIMER] HOT LOOP: ${nextPrayerName} in ${(delay / 1000).toFixed(1)}s`);
                    // Check again in 1 second (or the remaining delay if smaller)
                    const nextTick = Math.min(1000, delay);
                    prayerTimeoutRef.current = setTimeout(() => scheduleNextAdhanTimer(data), nextTick);
                }
            }
        }
    };

    const parsePrayerTime = (timeStr, pName, baseDate) => {
        try {
            if (!timeStr) return null;
            const cleanStr = timeStr.trim().toUpperCase();
            const parts = cleanStr.split(/[:\s]+/);
            let hours = parseInt(parts[0]);
            let minutes = parseInt(parts[1]);
            const isPM = cleanStr.includes('PM');
            const isAM = cleanStr.includes('AM');

            if (isPM && hours < 12) hours += 12;
            if (isAM && hours === 12) hours = 0;
            if (!isPM && !isAM && pName !== 'fajr' && pName !== 'sunrise' && hours < 12) hours += 12;

            const d = new Date(baseDate);
            d.setHours(hours, minutes, 0, 0); // Precision: 00 seconds, 000 ms
            return d;
        } catch (e) { return null; }
    };

    const updateAdhanDuration = async (val) => {
        setAdhanDuration(val);
        await AsyncStorage.setItem('adhan_duration', JSON.stringify(val));
    };

    return (
        <PrayerContext.Provider value={{
            prayerData,
            loading,
            adhanEnabled,
            adhanDuration,
            customAdhanUri,
            selectedVoice,
            toggleVoiceSelection: async (type) => {
                setSelectedVoice(type);
                await AsyncStorage.setItem('selected_voice', type);
            },
            isRecording,
            toggleAdhan: async (v) => { setAdhanEnabled(v); await AsyncStorage.setItem('adhan_enabled', JSON.stringify(v)); },
            updateAdhanDuration,
            startRecording,
            stopRecording,
            resetAudioToDefault,
            updatePrayerTime: async (item) => {
                const newData = prayerData.map(p => (p.month === item.month && p.date === item.date) ? item : p);
                setPrayerData(newData);
                await AsyncStorage.setItem('prayer_times', JSON.stringify(newData));
                scheduleAllNotifications(newData);
            },
            resetToDefaults: async () => { setPrayerData(defaultPrayerTimes); await AsyncStorage.setItem('prayer_times', JSON.stringify(defaultPrayerTimes)); await scheduleAllNotifications(defaultPrayerTimes); },
            setAllPrayerData: async (d) => { setPrayerData(d); await AsyncStorage.setItem('prayer_times', JSON.stringify(d)); },
            scheduleAllNotifications,
            playGlobalAdhan: (isTest = false) => triggerAdhanVoice(isTest)
        }}>
            {children}
        </PrayerContext.Provider>
    );
};

export const usePrayers = () => useContext(PrayerContext);
