// MUST BE LINE 1: THE ULTIMATE SYSTEM OVERRIDE
const originalLog = console.log;
const originalWarn = console.warn;
const originalError = console.error;

const NOISE = ['expo-notifications', 'remote notifications', 'Push notifications', 'fully supported', 'expo-av', 'deprecated', 'Development build', 'SafeAreaView', 'NativeEventEmitter'];

const filter = (orig, args) => {
    try {
        const msg = args.map(a => String(a)).join(' ');
        if (NOISE.some(n => msg.includes(n))) return;
        orig(...args);
    } catch (e) {
        // Fallback to original if something goes wrong
        orig(...args);
    }
};

// Hook every possible output channel using the saved original references to avoid recursion
console.log = (...a) => filter(originalLog, a);
console.warn = (...a) => filter(originalWarn, a);
console.error = (...a) => filter(originalError, a);

// Wipe terminal 2 seconds after boot to clear the "Handshake" errors
if (!global.__meeqat_cleaned) {
    global.__meeqat_cleaned = true;
    setTimeout(() => {
        originalLog("\x1Bc"); // ANSI Clear code using original reference
        originalLog("==========================================");
        originalLog("   MEEQAT APP - PRAYER ENGINE ACTIVE      ");
        originalLog("==========================================");
    }, 1500);
}

import { registerRootComponent } from 'expo';
import App from './App';

registerRootComponent(App);
