(function () {
    const STORAGE_KEY = "liveos.prototype.state.v1";

    function getTodayKey(date) {
        const currentDate = date || new Date();
        const year = currentDate.getFullYear();
        const month = String(currentDate.getMonth() + 1).padStart(2, "0");
        const day = String(currentDate.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    function readSnapshot() {
        try {
            const raw = window.localStorage.getItem(STORAGE_KEY);
            const parsed = raw ? JSON.parse(raw) : null;

            return parsed && typeof parsed === "object" && !Array.isArray(parsed)
                ? parsed
                : null;
        } catch (error) {
            return null;
        }
    }

    function writeSnapshot(snapshot) {
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
            return true;
        } catch (error) {
            return false;
        }
    }

    function createSnapshot(state) {
        return {
            version: 1,
            lastUpdatedDate: getTodayKey(),
            activeSession: state.activeSession || null,
            water: state.metrics.water.current,
            caffeine: state.metrics.caffeine.current,
            todos: state.todos,
            completedTodos: state.completedTodos,
            quickLogs: state.quickLogs,
            sessionHistory: state.sessionHistory,
            noInstagramMinutes: state.metrics.noInstagramMinutes.current,
            focusMinutes: state.metrics.focusMinutes.current
        };
    }

    function resetDailySnapshot(snapshot) {
        return {
            ...snapshot,
            lastUpdatedDate: getTodayKey(),
            activeSession: null,
            water: 0,
            caffeine: 0,
            completedTodos: [],
            quickLogs: [],
            noInstagramMinutes: 0,
            focusMinutes: 0,
            sessionHistory: Array.isArray(snapshot.sessionHistory) ? snapshot.sessionHistory : []
        };
    }

    function loadState() {
        const snapshot = readSnapshot();

        if (!snapshot) {
            return null;
        }

        if (snapshot.lastUpdatedDate !== getTodayKey()) {
            const resetSnapshot = resetDailySnapshot(snapshot);
            writeSnapshot(resetSnapshot);
            return resetSnapshot;
        }

        return snapshot;
    }

    function saveState(state) {
        return writeSnapshot(createSnapshot(state));
    }

    function resetToday() {
        const snapshot = readSnapshot() || {};
        const resetSnapshot = resetDailySnapshot(snapshot);
        writeSnapshot(resetSnapshot);
        return resetSnapshot;
    }

    function clearAllData() {
        try {
            window.localStorage.removeItem(STORAGE_KEY);
            return true;
        } catch (error) {
            return false;
        }
    }

    window.LiveOSStorage = {
        loadState,
        saveState,
        resetToday,
        clearAllData,
        getTodayKey
    };
})();
