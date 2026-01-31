/**
 * Converts a time string (e.g. "5:26", "12:41", "6:35 PM") into total minutes from midnight
 * to allow accurate comparisons regardless of format.
 */
export const timeToMinutes = (timeStr, prayerName) => {
    if (!timeStr || timeStr === '-----') return -1;

    // Remove any AM/PM if present but store it
    const lowerStr = timeStr.toLowerCase();
    const isExplicitPM = lowerStr.includes('pm');
    const isExplicitAM = lowerStr.includes('am');

    // Clean string to just "HH:MM"
    const cleanTime = timeStr.replace(/(am|pm|[^0-9:])/gi, '').trim();
    const [h, m] = cleanTime.split(':').map(val => parseInt(val) || 0);

    let hours = h;
    let minutes = m;

    // Logic based on prayer name if AM/PM isn't explicit
    const name = prayerName.toLowerCase();

    if (isExplicitPM) {
        if (hours < 12) hours += 12;
    } else if (isExplicitAM) {
        if (hours === 12) hours = 0;
    } else {
        // Automatic assignment for clean "5:30" style inputs
        if (name === 'fajr' || name === 'sunrise') {
            if (hours === 12) hours = 0; // 12:30 -> 00:30
            // Otherwise assume AM (e.g. 5:30 is 5:30)
        } else if (name === 'dhuhr') {
            if (hours < 10) hours += 12; // 1:30 -> 13:30 (Dhuhr can be 12 or 1)
            // 12:30 stays 12:30
        } else if (name === 'asr' || name === 'maghrib' || name === 'isha') {
            if (hours < 12) hours += 12; // 6:30 -> 18:30
        }
    }

    return hours * 60 + minutes;
};

/**
 * Formats minutes from midnight back to a pretty 12-hour string with AM/PM
 */
export const formatTo12Hour = (minutes) => {
    if (minutes < 0) return '-----';
    let hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    const period = hours >= 12 ? 'PM' : 'AM';

    hours = hours % 12;
    if (hours === 0) hours = 12;

    return `${hours}:${mins < 10 ? '0' + mins : mins} ${period}`;
};
