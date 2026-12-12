(function () {
    const STORAGE_KEY = "liveos.prototype.state.v1";
    const EXTRA_METRICS = ["steps","workoutMinutes","entertainmentMinutes","moodChecks","memories","windDownMinutes","sleepiness","magnesium","clarity","brainDump"];
    let storageLocked = false;
    function extraMetricValues(state) {
        return Object.fromEntries(EXTRA_METRICS.map(key => [key, state.metrics[key].current]));
    }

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
            if (raw === null) return null;
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) || parsed.version !== 1) throw Error("Unsupported local snapshot");
            return parsed;
        } catch (error) {
            // Never overwrite unreadable or newer-format data with a fresh state.
            storageLocked = true;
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
            control: state.control || state.controlBackup,
            water: state.metrics.water.current,
            caffeine: state.metrics.caffeine.current,
            todos: state.todos,
            completedTodos: state.completedTodos,
            quickLogs: state.quickLogs,
            sessionHistory: state.sessionHistory,
            noInstagramMinutes: state.metrics.noInstagramMinutes.current,
            focusMinutes: state.metrics.focusMinutes.current,
            metricValues: extraMetricValues(state)
        };
    }

    function resetDailySnapshot(snapshot, keepActive = false) {
        return {
            ...snapshot,
            lastUpdatedDate: getTodayKey(),
            activeSession: keepActive ? snapshot.activeSession || null : null,
            water: 0,
            caffeine: 0,
            completedTodos: [],
            todos: Array.isArray(snapshot.todos) ? snapshot.todos.map((todo) => ({ ...todo, completed: false })) : snapshot.todos,
            quickLogs: Array.isArray(snapshot.quickLogs) ? snapshot.quickLogs : [],
            metricValues: Object.fromEntries(EXTRA_METRICS.map(key => [key,0])),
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
            // Loading a new day must not end a real session or erase capture history.
            const resetSnapshot = resetDailySnapshot(snapshot, true);
            return writeSnapshot(resetSnapshot) ? resetSnapshot : snapshot;
        }

        return snapshot;
    }

    function saveState(state) {
        return !storageLocked && writeSnapshot(createSnapshot(state));
    }

    // Validate the whole export before touching the existing local snapshot.
    function validateBackup(raw) {
        const fail = (reason) => { throw new Error("Invalid backup: " + reason); };
        const record = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
        const string = (v, label, allowEmpty = false) => {
            if (typeof v !== "string" || (!allowEmpty && !v.trim())) fail(label);
            return v;
        };
        const number = (v, label) => {
            if (!Number.isFinite(v) || v < 0) fail(label);
            return v;
        };
        const date = (v, label) => {
            if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) fail(label);
            const d = new Date(v + "T00:00:00.000Z");
            if (!Number.isFinite(d.getTime()) || d.toISOString().slice(0, 10) !== v) fail(label);
            return v;
        };
        const timestamp = (v, label) => {
            if (typeof v !== "string" || !Number.isFinite(Date.parse(v))) fail(label);
            return v;
        };
        const sessionIds = new Set(window.LiveOSSessions.builtIns.map((s) => s.id));
        const sessionId = (v, label) => {
            if (!sessionIds.has(v)) fail(label);
            return v;
        };
        const list = (v, label, map) => {
            if (!Array.isArray(v)) fail(label);
            return v.map(map);
        };
        if (!record(raw) || (raw.version !== undefined && raw.version !== 1)) fail("unsupported format");
        const backupDate = date(raw.date, "date");
        if (backupDate > getTodayKey()) fail("backup date is in the future");
        timestamp(raw.exportedAt, "exportedAt");
        const seenTodos = new Set();
        const todos = list(raw.todos, "todos", (t) => {
            if (!record(t)) fail("todo");
            const id = string(t.id, "todo ID");
            if (seenTodos.has(id)) fail("duplicate todo ID");
            seenTodos.add(id);
            if (typeof t.completed !== "boolean") fail("todo completion");
            return {
                id, label: string(t.label, "todo label"),
                sessions: list(t.sessions, "todo sessions", (s) => sessionId(s, "todo session")),
                completed: t.completed, userCreated: t.userCreated === true,
                createdAt: t.createdAt == null ? null : timestamp(t.createdAt, "todo creation"),
                updatedAt: t.updatedAt == null ? null : timestamp(t.updatedAt, "todo update")
            };
        });
        const quickLogs = list(raw.quickLogs, "quick logs", (l) => {
            if (!record(l) || !record(l.payload)) fail("quick log");
            const payload = {};
            for (const key of ["note", "todo", "todoId"]) {
                if (l.payload[key] !== undefined) payload[key] = string(l.payload[key], "log " + key, true);
            }
            if (l.payload.amount !== undefined) payload.amount = number(l.payload.amount, "log amount");
            if (l.payload.placeholder !== undefined) {
                if (typeof l.payload.placeholder !== "boolean") fail("log placeholder");
                payload.placeholder = l.payload.placeholder;
            }
            // Reject rather than silently discard unknown fields in a future schema.
            if (Object.keys(l.payload).some((key) => !["note", "todo", "todoId", "amount", "placeholder"].includes(key))) fail("unsupported log payload");
            return {
                id: string(l.id, "log ID"), type: string(l.type, "log type"),
                label: string(l.label, "log label"), session: string(l.session, "log session"),
                sessionId: l.sessionId == null ? null : sessionId(l.sessionId, "log session ID"),
                payload, createdAt: timestamp(l.createdAt, "log time"), date: date(l.date, "log date")
            };
        });
        const sessionHistory = list(raw.sessionHistory, "session history", (h) => {
            if (!record(h)) fail("session history entry");
            const start = timestamp(h.start, "session start");
            const end = timestamp(h.end, "session end");
            if (Date.parse(end) < Date.parse(start)) fail("session time order");
            const completion = number(h.completion, "session completion");
            if (completion > 100) fail("session completion");
            const entry = {
                id: string(h.id, "history ID"), session: string(h.session, "session name"),
                sessionId: sessionId(h.sessionId, "history session ID"), start, end,
                duration: number(h.duration, "session duration"), completion,
                date: h.date == null ? getTodayKey(new Date(end)) : date(h.date, "history date")
            };
            if (h.review !== undefined && h.review !== null) {
                if (!record(h.review) || !["Completed", "Partial", "Skipped"].includes(h.review.status)) fail("session review");
                entry.review = { status: h.review.status, note: string(h.review.note || "", "review note", true) };
            }
            return entry;
        });
        let activeSession = null;
        if (raw.activeSession !== null) {
            const a = raw.activeSession;
            if (!record(a) || a.status !== "active") fail("active session");
            activeSession = {
                id: sessionId(a.id, "active session ID"), status: "active",
                startTime: timestamp(a.startTime, "active session start"),
                duration: number(a.duration, "active session duration")
            };
        }
        const control = raw.control === undefined ? window.LiveOSControl.initial(activeSession ? activeSession.id : null) : window.LiveOSControl.hydrate(raw.control);
        if (activeSession && control.activeId !== activeSession.id) fail("active session and life state disagree");
        const metricValues = Object.fromEntries(EXTRA_METRICS.map(key => [key,0]));
        if (raw.metricValues !== undefined) {
            if (!record(raw.metricValues) || Object.keys(raw.metricValues).some(key=>!EXTRA_METRICS.includes(key))) fail("unsupported metric values");
            for (const key of EXTRA_METRICS) if (raw.metricValues[key] !== undefined) metricValues[key] = number(raw.metricValues[key], "metric " + key);
        }
        const older = backupDate !== getTodayKey();
        const snapshot = {
            version: 1, lastUpdatedDate: backupDate, activeSession, control, metricValues,
            water: number(raw.water, "water"), caffeine: number(raw.caffeine, "caffeine"),
            todos, completedTodos: todos.filter((t) => t.completed).map((t) => t.id),
            quickLogs, sessionHistory,
            // Legacy Sprint 7 exports omit these metrics; never restore demo values.
            noInstagramMinutes: raw.noInstagramMinutes === undefined ? 0 : number(raw.noInstagramMinutes, "no Instagram minutes"),
            focusMinutes: raw.focusMinutes === undefined ? 0 : number(raw.focusMinutes, "focus minutes")
        };
        return { snapshot, older };
    }

    function restoreBackup(raw) {
        const { snapshot, older } = validateBackup(raw);
        const next = older ? resetDailySnapshot(snapshot) : snapshot;
        if (!writeSnapshot(next)) throw new Error("Could not save backup; existing data was not replaced.");
        storageLocked = false;
        return true;
    }

    function resetToday() {
        const snapshot = readSnapshot();
        if (!snapshot || storageLocked) return null;
        const resetSnapshot = resetDailySnapshot(snapshot, true);
        return writeSnapshot(resetSnapshot) ? resetSnapshot : null;
    }

    function clearAllData() {
        try {
            window.localStorage.removeItem(STORAGE_KEY);
            storageLocked = false;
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
        getTodayKey,
        validateBackup,
        restoreBackup,
        extraMetricValues,
        isLocked: () => storageLocked
    };
})();
