(function () {
    function getLocalDateTime(now) {
        const current = now || new Date();
        const hours = String(current.getHours()).padStart(2, "0");
        const minutes = String(current.getMinutes()).padStart(2, "0");

        return {
            time: `${hours}:${minutes}`,
            timeValue: `${hours}:${minutes}`,
            dateLabel: new Intl.DateTimeFormat(undefined, {
                weekday: "short",
                month: "short",
                day: "numeric"
            }).format(current),
            dateValue: window.LiveOSStorage.getTodayKey(current)
        };
    }

    function createBaseState() {
        const reportDateTime = getLocalDateTime();
        return {
            dailyReport: {
                product: "LiveOS",
                title: "Daily Report",
                time: reportDateTime.time,
                timeValue: reportDateTime.timeValue,
                dateLabel: reportDateTime.dateLabel,
                dateValue: reportDateTime.dateValue
            },
            modules: {
                quickLog: { eyebrow: "Capture", title: "Quick Log" },
                stageBars: { eyebrow: "Progress", title: "Session Progress" },
                today: { eyebrow: "Action", title: "Today" },
                stageMenu: { eyebrow: "State", title: "Session Menu" }
            },
            activeSession: null,
            control: window.LiveOSControl.initial(),
            controlBackup: null,
            globalProgress: [
                { id: "water", label: "Water", source: "water", unit: "ml" },
                { id: "steps", label: "Steps", source: "steps", unit: "" },
                { id: "no-instagram", label: "No Instagram", source: "noInstagramMinutes", unit: "min" }
            ],
            globalQuickActions: [
                { id: "water", label: "Water", icon: "💧", kind: "water", ariaLabel: "Log water" },
                { id: "caffeine", label: "Caffeine", icon: "☕", kind: "caffeine", ariaLabel: "Log caffeine" },
                { id: "mood", label: "Mood", icon: "❤️", kind: "mood", ariaLabel: "Log mood" },
                { id: "blood-pressure", label: "Blood Pressure", icon: "🩸", kind: "bloodPressure", ariaLabel: "Log blood pressure" },
                { id: "quick-note", label: "Quick Note", icon: "📝", kind: "note", ariaLabel: "Add a quick note" },
                { id: "todo", label: "Todo", icon: "✅", kind: "todo", ariaLabel: "Add a todo" },
                { id: "supplement", label: "Supplement", icon: "💊", kind: "supplement", ariaLabel: "Log supplement" }
            ],
            metrics: {
                water: { current: 0, target: 2500, increment: 250, unit: "ml" },
                caffeine: { current: 0, target: 3, increment: 1, unit: "serving" },
                steps: { current: 0, target: 12000, unit: "" },
                focusMinutes: { current: 0, target: 360, increment: 25, unit: "min" },
                noInstagramMinutes: { current: 0, target: 600, unit: "min" },
                workoutMinutes: { current: 0, target: 60, increment: 10, unit: "min" },
                entertainmentMinutes: { current: 0, target: 90, increment: 15, unit: "min" },
                moodChecks: { current: 0, target: 1, increment: 1, unit: "" },
                memories: { current: 0, target: 1, increment: 1, unit: "" },
                windDownMinutes: { current: 0, target: 60, increment: 10, unit: "min" },
                sleepiness: { current: 0, target: 1, increment: 1, unit: "" },
                magnesium: { current: 0, target: 1, increment: 1, unit: "" },
                clarity: { current: 0, target: 100, increment: 10, unit: "%" },
                brainDump: { current: 0, target: 1, increment: 1, unit: "" },
                todoReview: { current: 0, target: 1, unit: "" }
            },
            todos: [
                { id: "physics", label: "物理 30 分鐘", sessions: ["study"], completed: false },
                { id: "calculus", label: "數甲定積分", sessions: ["study"], completed: false },
                { id: "review-study", label: "Review study state", sessions: ["study"], completed: false },
                { id: "walk", label: "Zone 2 walk", sessions: ["workout"], completed: false },
                { id: "mobility", label: "Mobility reset", sessions: ["workout"], completed: false },
                { id: "protein", label: "Protein after workout", sessions: ["workout"], completed: false },
                { id: "movie", label: "Choose one film intentionally", sessions: ["entertainment"], completed: false },
                { id: "music", label: "Listen without scrolling", sessions: ["entertainment"], completed: false },
                { id: "message-friend", label: "Send one kind message", sessions: ["entertainment"], completed: false },
                { id: "dim-lights", label: "Dim lights", sessions: ["sleep"], completed: false },
                { id: "journal", label: "Two-line shutdown journal", sessions: ["sleep"], completed: false },
                { id: "prepare-bed", label: "Prepare bed", sessions: ["sleep"], completed: false },
                { id: "liveos", label: "整理 LiveOS", sessions: ["planning"], completed: false },
                { id: "weekly-plan", label: "Draft weekly priorities", sessions: ["planning"], completed: false },
                { id: "calendar-review", label: "Review calendar", sessions: ["planning"], completed: false }
            ],
            completedTodos: [],
            quickLogs: [],
            sessionHistory: [],
            lastUpdatedDate: window.LiveOSStorage.getTodayKey()
        };
    }

    function hydrateSession(savedSession) {
        if (!savedSession || savedSession.status !== "active") {
            return null;
        }

        const session = window.LiveOSSessions.createSession(savedSession.id, savedSession.startTime);

        if (!session) {
            return null;
        }

        return {
            ...session,
            duration: savedSession.duration || 0,
            status: "active"
        };
    }

    function hydrateTodos(baseTodos, savedTodos, completedTodos) {
        const hasSavedTodos = Array.isArray(savedTodos);
        const sourceTodos = hasSavedTodos ? savedTodos : baseTodos;
        const completed = new Set(Array.isArray(completedTodos) ? completedTodos : []);

        return sourceTodos
            .filter((todo) => todo && todo.id && todo.label)
            .map((todo) => ({
                id: String(todo.id),
                label: String(todo.label),
                sessions: Array.isArray(todo.sessions) ? todo.sessions : [],
                completed: completed.has(todo.id) || todo.completed === true,
                userCreated: todo.userCreated === true,
                createdAt: todo.createdAt || null,
                updatedAt: todo.updatedAt || null
            }));
    }

    function createState() {
        const baseState = createBaseState();
        const savedState = window.LiveOSStorage.loadState();

        if (!savedState) {
            return baseState;
        }

        baseState.activeSession = hydrateSession(savedState.activeSession);
        try {
            baseState.control = savedState.control === undefined
                ? window.LiveOSControl.initial(baseState.activeSession ? baseState.activeSession.id : null)
                : window.LiveOSControl.hydrate(savedState.control);
            if (baseState.activeSession && baseState.control.activeId !== baseState.activeSession.id) throw Error("State mismatch");
        } catch (error) {
            // Preserve invalid stored control data for recovery; disable actions instead of silently resetting it.
            baseState.control = null;
            baseState.controlBackup = savedState.control;
        }
        baseState.metrics.water.current = Number.isFinite(savedState.water) ? savedState.water : baseState.metrics.water.current;
        baseState.metrics.caffeine.current = Number.isFinite(savedState.caffeine) ? savedState.caffeine : baseState.metrics.caffeine.current;
        baseState.metrics.noInstagramMinutes.current = Number.isFinite(savedState.noInstagramMinutes)
            ? savedState.noInstagramMinutes
            : baseState.metrics.noInstagramMinutes.current;
        baseState.metrics.focusMinutes.current = Number.isFinite(savedState.focusMinutes)
            ? savedState.focusMinutes
            : baseState.metrics.focusMinutes.current;
        for (const key of Object.keys(window.LiveOSStorage.extraMetricValues(baseState))) {
            const value = savedState.metricValues?.[key];
            if (Number.isFinite(value) && value >= 0) baseState.metrics[key].current = value;
        }
        baseState.completedTodos = Array.isArray(savedState.completedTodos) ? savedState.completedTodos : [];
        baseState.todos = hydrateTodos(baseState.todos, savedState.todos, baseState.completedTodos);
        baseState.quickLogs = Array.isArray(savedState.quickLogs) ? savedState.quickLogs : [];
        baseState.sessionHistory = Array.isArray(savedState.sessionHistory) ? savedState.sessionHistory : [];
        baseState.lastUpdatedDate = savedState.lastUpdatedDate || window.LiveOSStorage.getTodayKey();

        return baseState;
    }

    const state = createState();
    const subscribers = new Set();

    const copy = value => JSON.parse(JSON.stringify(value));
    syncActiveSessionProgress();
    let lastCommitted = copy(state);
    // Do not rewrite a corrupt snapshot; display a warning and require explicit recovery.
    if (state.lastUpdatedDate === window.LiveOSStorage.getTodayKey()) window.LiveOSStorage.saveState(state);

    function createId(prefix) {
        if (window.crypto && typeof window.crypto.randomUUID === "function") {
            return `${prefix}-${window.crypto.randomUUID()}`;
        }

        return `${prefix}-${Date.now()}-${Math.round(Math.random() * 100000)}`;
    }

    function publish() {
        subscribers.forEach(subscriber => subscriber(state));
    }

    function emit() {
        syncActiveSessionProgress();
        state.lastUpdatedDate = window.LiveOSStorage.getTodayKey();
        if (!window.LiveOSStorage.saveState(state)) {
            Object.assign(state, copy(lastCommitted));
            publish();
            return false;
        }
        lastCommitted = copy(state);
        publish();
        return true;
    }

    function ensureDay() {
        if (state.lastUpdatedDate === window.LiveOSStorage.getTodayKey()) return true;
        const metrics = Object.fromEntries(Object.entries(state.metrics).map(([key, metric])=>[key,{...metric,current:0}]));
        return commitControl({metrics,completedTodos:[],todos:state.todos.map(todo=>({...todo,completed:false}))});
    }

    function subscribe(subscriber) {
        subscribers.add(subscriber);
        subscriber(state);

        return function unsubscribe() {
            subscribers.delete(subscriber);
        };
    }

    function getMetric(source) {
        return state.metrics[source] || { current: 0, target: 1, unit: "" };
    }

    function getActiveSession() {
        if (!state.activeSession || state.activeSession.status !== "active") {
            return null;
        }

        return state.activeSession;
    }

    function getAvailableQuickActions() {
        const activeSession = getActiveSession();
        return activeSession ? activeSession.quickActions : state.globalQuickActions;
    }

    function getProgressItems() {
        const activeSession = getActiveSession();
        const progressItems = activeSession ? activeSession.progress : state.globalProgress;

        return progressItems.map((item) => {
            const metric = getMetric(item.source);

            return {
                ...item,
                current: metric.current,
                target: metric.target,
                unit: item.unit || metric.unit
            };
        });
    }

    function getTodayTodos() {
        const activeSession = getActiveSession();

        if (!activeSession) {
            return state.todos;
        }

        return state.todos.filter((todo) => (
            activeSession.recommendedTodos.includes(todo.id) ||
            (Array.isArray(todo.sessions) && todo.sessions.includes(activeSession.id))
        ));
    }

    function getActiveSessionTodos() {
        return getTodayTodos();
    }

    function getTodoProgress() {
        const todayTodos = getTodayTodos();
        const completed = todayTodos.filter((todo) => todo.completed).length;
        const total = todayTodos.length;

        return {
            completed,
            total,
            ratio: total ? completed / total : 0
        };
    }

    function syncCompletedTodos() {
        state.completedTodos = state.todos
            .filter((todo) => todo.completed)
            .map((todo) => todo.id);
    }

    function syncTodoReviewProgress() {
        const todoProgress = getTodoProgress();
        state.metrics.todoReview.current = todoProgress.completed;
        state.metrics.todoReview.target = Math.max(todoProgress.total, 1);
    }

    function syncActiveSessionProgress() {
        syncCompletedTodos();
        syncTodoReviewProgress();

        if (!state.activeSession) {
            return;
        }

        if (state.activeSession.status === "active") {
            state.activeSession.duration = window.LiveOSSessions.getElapsedSeconds(state.activeSession, new Date());
        }

        state.activeSession.progress = state.activeSession.progress.map((item) => {
            const metric = getMetric(item.source);

            return {
                ...item,
                current: metric.current,
                target: metric.target,
                unit: item.unit || metric.unit
            };
        });
    }

    // Persist the session and environment transaction together before publishing to the UI.
    function commitControl(patch) {
        const candidate = {...state, ...patch, lastUpdatedDate: window.LiveOSStorage.getTodayKey()};
        if (!window.LiveOSStorage.saveState(candidate)) return false;
        Object.assign(state, candidate);
        syncActiveSessionProgress();
        lastCommitted = copy(state);
        publish();
        return true;
    }

    function startSession(sessionId) {
        if (!ensureDay()) return false;
        if (!state.control) return false;
        if (state.activeSession && state.activeSession.id === sessionId && state.activeSession.status === "active") return true;
        const at = new Date().toISOString();
        const nextSession = window.LiveOSSessions.createSession(sessionId, at);
        if (!nextSession) return false;
        const history = [...state.sessionHistory];
        if (state.activeSession && state.activeSession.status === "active") {
            const entry = window.LiveOSSessions.createHistoryEntry(state.activeSession, at);
            history.unshift({...entry,review:{status:"Partial",note:"Ended by starting another session."},date:window.LiveOSStorage.getTodayKey(new Date(at))});
        }
        return commitControl({
            activeSession:nextSession,
            sessionHistory:history,
            control:window.LiveOSControl.transition(state.control,sessionId,at)
        });
    }

    function exitSession(review) {
        if (!ensureDay()) return false;
        if (!state.activeSession || state.activeSession.status !== "active" || !state.control) return false;
        const at = new Date().toISOString();
        const entry = window.LiveOSSessions.createHistoryEntry(state.activeSession,at);
        const sessionReview = review || {};
        const status = sessionReview.status || "Completed";
        if (!["Completed","Partial","Skipped"].includes(status)) return false;
        return commitControl({
            activeSession:null,
            sessionHistory:[{...entry,review:{status,note:sessionReview.note || ""},date:window.LiveOSStorage.getTodayKey(new Date(at))},...state.sessionHistory],
            control:window.LiveOSControl.transition(state.control,null,at)
        });
    }

    function setVirtualDevice(device,value) {
        if (!ensureDay()) return false;
        if (!state.control) return false;
        return commitControl({control:window.LiveOSControl.manual(state.control,device,value)});
    }

    function reapplyScene() {
        if (!ensureDay()) return false;
        if (!state.control || state.control.activeId === null) return false;
        return commitControl({control:window.LiveOSControl.applyScene(state.control,state.control.activeId)});
    }

    function leaveLifeState() {
        if (!ensureDay()) return false;
        if (!state.control || state.activeSession) return false;
        return commitControl({control:window.LiveOSControl.transition(state.control,null)});
    }

    function addQuickLog(action, message, payload) {
        const activeSession = getActiveSession();

        state.quickLogs = [
            {
                id: createId(action.kind),
                type: action.kind,
                label: message,
                session: activeSession ? activeSession.name : "Global",
                sessionId: activeSession ? activeSession.id : null,
                payload: payload || {},
                createdAt: new Date().toISOString(),
                date: window.LiveOSStorage.getTodayKey()
            },
            ...state.quickLogs
        ];
    }

    function incrementMetric(source, amount) {
        const metric = getMetric(source);
        const increment = Number.isFinite(amount) ? amount : metric.increment || 1;
        metric.current = source === "clarity" ? Math.min(metric.current + increment, 100) : metric.current + increment;
    }

    function handleQuickAction(actionId) {
        if (!ensureDay()) return "Not saved: daily reset failed";
        const action = getAvailableQuickActions().find((item) => item.id === actionId);

        if (!action) {
            return "Action unavailable";
        }

        let message = `${action.label} placeholder saved`;
        const payload = { placeholder: true };

        if (action.kind === "water") {
            incrementMetric("water", state.metrics.water.increment);
            message = `Water +${state.metrics.water.increment} ${state.metrics.water.unit}`;
            payload.placeholder = false;
            payload.amount = state.metrics.water.increment;
        }

        if (action.kind === "focus") {
            incrementMetric("focusMinutes", state.metrics.focusMinutes.increment);
            message = `Focus +${state.metrics.focusMinutes.increment} min`;
            payload.placeholder = false;
        }

        if (action.kind === "heartRate") {
            message = "Heart rate placeholder saved";
        }

        if (action.kind === "caffeine") {
            incrementMetric("caffeine", state.metrics.caffeine.increment);
            message = "Caffeine logged";
            payload.placeholder = false;
        }

        if (action.kind === "weight") {
            message = "Weight placeholder saved";
        }

        if (action.kind === "supplement" || action.kind === "magnesium") {
            if (action.kind === "magnesium") {
                incrementMetric("magnesium", 1);
            }

            message = `${action.label} logged`;
            payload.placeholder = false;
        }

        if (action.kind === "mood") {
            incrementMetric("moodChecks", 1);
            message = "Mood placeholder saved";
        }

        if (action.kind === "bloodPressure") {
            message = "Blood pressure placeholder saved";
        }

        if (action.kind === "sleepiness") {
            incrementMetric("sleepiness", 1);
            message = "Sleepiness placeholder saved";
        }

        if (action.kind === "brainDump") {
            incrementMetric("brainDump", 1);
            message = "Brain dump placeholder saved";
        }

        if (action.kind === "photo" || action.kind === "memory") {
            incrementMetric("memories", 1);
            message = `${action.label} placeholder saved`;
        }

        if (action.kind === "calendarNote") {
            incrementMetric("clarity", state.metrics.clarity.increment);
            message = "Calendar note placeholder saved";
        }

        addQuickLog(action, message, payload);
        return emit() ? message : "Not saved: storage unavailable";
    }

    function addTodo(label) {
        if (!ensureDay()) return null;
        const trimmedLabel = String(label || "").trim();

        if (!trimmedLabel) {
            return null;
        }

        const activeSession = getActiveSession();
        const todo = {
            id: createId("todo"),
            label: trimmedLabel,
            sessions: activeSession ? [activeSession.id] : [],
            completed: false,
            userCreated: true,
            createdAt: new Date().toISOString(),
            updatedAt: null
        };

        state.todos = [todo, ...state.todos];
        addQuickLog(
            { id: "todo", label: "Todo", kind: "todo" },
            `Todo created: ${trimmedLabel}`,
            { todoId: todo.id, todo: trimmedLabel, placeholder: false }
        );
        return emit() ? todo : null;
    }

    function editTodo(todoId, label) {
        if (!ensureDay()) return false;
        const todo = state.todos.find((item) => item.id === todoId);
        const trimmedLabel = String(label || "").trim();

        if (!todo || !trimmedLabel) {
            return false;
        }

        todo.label = trimmedLabel;
        todo.updatedAt = new Date().toISOString();
        return emit();
    }

    function deleteTodo(todoId) {
        if (!ensureDay()) return false;
        const originalLength = state.todos.length;
        state.todos = state.todos.filter((todo) => todo.id !== todoId);

        if (state.todos.length === originalLength) {
            return false;
        }

        return emit();
    }

    function saveQuickNote(note) {
        if (!ensureDay()) return "Not saved: daily reset failed";
        const trimmedNote = String(note || "").trim();

        if (!trimmedNote) {
            return "Quick note is empty";
        }

        addQuickLog(
            { id: "quick-note", label: "Quick Note", kind: "note" },
            "Quick note saved",
            { note: trimmedNote, placeholder: false }
        );
        return emit() ? "Quick note saved" : "Not saved: storage unavailable";
    }

    function toggleTodo(todoId) {
        if (!ensureDay()) return false;
        const todo = state.todos.find((item) => item.id === todoId);

        if (!todo) {
            return;
        }

        todo.completed = !todo.completed;
        return emit();
    }

    function getRecentQuickNotes(limit) {
        return state.quickLogs
            .filter((log) => log.type === "note" && log.payload && log.payload.note)
            .slice(0, limit || 3);
    }

    function getRecentSessions(limit) {
        return state.sessionHistory.slice(0, limit || 8);
    }

    function getRecentQuickLogs(limit) {
        return state.quickLogs.slice(0, limit || 12);
    }

    function getTodaySummary() {
        const todayKey = window.LiveOSStorage.getTodayKey();
        const sessionsCompletedToday = state.sessionHistory
            .filter((entry) => entry.date === todayKey && entry.review && entry.review.status === "Completed")
            .length;

        return {
            water: state.metrics.water.current,
            waterUnit: state.metrics.water.unit,
            caffeine: state.metrics.caffeine.current,
            caffeineUnit: state.metrics.caffeine.unit,
            completedTodos: state.completedTodos.length,
            totalTodos: state.todos.length,
            sessionsCompletedToday
        };
    }

    function refreshClock() {
        const ready = ensureDay();
        state.dailyReport = {...state.dailyReport,...getLocalDateTime()};
        return ready;
    }

    function getExportData() {
        return {
            version: 1,
            date: state.lastUpdatedDate,
            exportedAt: new Date().toISOString(),
            activeSession: state.activeSession || null,
            control: state.control || state.controlBackup,
            water: state.metrics.water.current,
            caffeine: state.metrics.caffeine.current,
            noInstagramMinutes: state.metrics.noInstagramMinutes.current,
            focusMinutes: state.metrics.focusMinutes.current,
            metricValues: window.LiveOSStorage.extraMetricValues(state),
            todos: state.todos,
            quickLogs: state.quickLogs,
            sessionHistory: state.sessionHistory
        };
    }

    function clearAllData() {
        return window.LiveOSStorage.clearAllData();
    }

    window.state = state;
    window.LiveOSState = {
        state,
        subscribe,
        startSession,
        exitSession,
        setVirtualDevice,
        reapplyScene,
        leaveLifeState,
        handleQuickAction,
        addTodo,
        editTodo,
        deleteTodo,
        saveQuickNote,
        toggleTodo,
        clearAllData,
        refreshClock,
        getAvailableQuickActions,
        getProgressItems,
        getTodayTodos,
        getActiveSessionTodos,
        getTodoProgress,
        getRecentQuickNotes,
        getRecentSessions,
        getRecentQuickLogs,
        getTodaySummary,
        getExportData
    };
})();
