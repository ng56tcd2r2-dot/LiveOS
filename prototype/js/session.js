(function () {
    const BUILT_IN_SESSIONS = [
        {
            id: "study",
            name: "Study",
            icon: "📘",
            description: "Deep work is your priority.",
            theme: "focus",
            quickActions: [
                { id: "water", label: "Water", icon: "💧", kind: "water", ariaLabel: "Log water for Study" },
                { id: "focus", label: "Focus", icon: "⏱", kind: "focus", ariaLabel: "Log a focus block" },
                { id: "quick-note", label: "Quick Note", icon: "📝", kind: "note", ariaLabel: "Add a study note" },
                { id: "todo", label: "Todo", icon: "✅", kind: "todo", ariaLabel: "Add a study todo" }
            ],
            recommendedTodos: ["physics", "calculus", "review-study"],
            progress: [
                { id: "focus", label: "Focus", source: "focusMinutes", unit: "min" },
                { id: "water", label: "Water", source: "water", unit: "ml" },
                { id: "no-instagram", label: "No Instagram", source: "noInstagramMinutes", unit: "min" }
            ]
        },
        {
            id: "workout",
            name: "Workout",
            icon: "🏋️",
            description: "Movement creates momentum.",
            theme: "movement",
            quickActions: [
                { id: "water", label: "Water", icon: "💧", kind: "water", ariaLabel: "Log water for Workout" },
                { id: "heart-rate", label: "Heart Rate", icon: "❤️", kind: "heartRate", ariaLabel: "Log heart rate" },
                { id: "weight", label: "Weight", icon: "⚖️", kind: "weight", ariaLabel: "Log weight" },
                { id: "supplement", label: "Supplement", icon: "💊", kind: "supplement", ariaLabel: "Log supplement" }
            ],
            recommendedTodos: ["walk", "mobility", "protein"],
            progress: [
                { id: "movement", label: "Movement", source: "workoutMinutes", unit: "min" },
                { id: "steps", label: "Steps", source: "steps", unit: "" },
                { id: "water", label: "Water", source: "water", unit: "ml" }
            ]
        },
        {
            id: "entertainment",
            name: "Entertainment",
            icon: "🎧",
            description: "Relax intentionally.",
            theme: "leisure",
            quickActions: [
                { id: "mood", label: "Mood", icon: "❤️", kind: "mood", ariaLabel: "Log entertainment mood" },
                { id: "photo", label: "Photo", icon: "📷", kind: "photo", ariaLabel: "Save a photo memory" },
                { id: "memory", label: "Memory", icon: "✨", kind: "memory", ariaLabel: "Save a memory" }
            ],
            recommendedTodos: ["movie", "music", "message-friend"],
            progress: [
                { id: "intentional-rest", label: "Intentional Rest", source: "entertainmentMinutes", unit: "min" },
                { id: "mood-check", label: "Mood Check", source: "moodChecks", unit: "" },
                { id: "memory", label: "Memory", source: "memories", unit: "" }
            ]
        },
        {
            id: "sleep",
            name: "Sleep",
            icon: "🌙",
            description: "Recovery is today's investment.",
            theme: "recovery",
            quickActions: [
                { id: "mood", label: "Mood", icon: "❤️", kind: "mood", ariaLabel: "Log sleep mood" },
                { id: "sleepiness", label: "Sleepiness", icon: "🌙", kind: "sleepiness", ariaLabel: "Log sleepiness" },
                { id: "magnesium", label: "Magnesium", icon: "💊", kind: "magnesium", ariaLabel: "Log magnesium" }
            ],
            recommendedTodos: ["dim-lights", "journal", "prepare-bed"],
            progress: [
                { id: "wind-down", label: "Wind Down", source: "windDownMinutes", unit: "min" },
                { id: "sleepiness", label: "Sleepiness", source: "sleepiness", unit: "" },
                { id: "magnesium", label: "Magnesium", source: "magnesium", unit: "" }
            ]
        },
        {
            id: "planning",
            name: "Planning",
            icon: "🗓",
            description: "Clarify before acting.",
            theme: "clarity",
            quickActions: [
                { id: "brain-dump", label: "Brain Dump", icon: "🧠", kind: "brainDump", ariaLabel: "Add a brain dump" },
                { id: "todo", label: "Todo", icon: "✅", kind: "todo", ariaLabel: "Add a planning todo" },
                { id: "calendar-note", label: "Calendar Note", icon: "📅", kind: "calendarNote", ariaLabel: "Add a calendar note" }
            ],
            recommendedTodos: ["liveos", "weekly-plan", "calendar-review"],
            progress: [
                { id: "clarity", label: "Clarity", source: "clarity", unit: "%" },
                { id: "brain-dump", label: "Brain Dump", source: "brainDump", unit: "" },
                { id: "todo-review", label: "Todo Review", source: "todoReview", unit: "" }
            ]
        }
    ];

    function getSessionTemplate(sessionId) {
        return BUILT_IN_SESSIONS.find((session) => session.id === sessionId) || null;
    }

    function clone(value) {
        return JSON.parse(JSON.stringify(value));
    }

    function createSession(sessionId, startTime) {
        const template = getSessionTemplate(sessionId);

        if (!template) {
            return null;
        }

        return {
            ...clone(template),
            startTime: startTime || new Date().toISOString(),
            duration: 0,
            status: "active"
        };
    }

    function getProgressRatio(progressItem) {
        if (!progressItem || !progressItem.target) {
            return 0;
        }

        return Math.min(progressItem.current / progressItem.target, 1);
    }

    function getSessionCompletion(session) {
        if (!session || !session.progress.length) {
            return 0;
        }

        const total = session.progress.reduce((sum, item) => sum + getProgressRatio(item), 0);
        return Math.round((total / session.progress.length) * 100);
    }

    function getElapsedSeconds(session, now) {
        if (!session || !session.startTime || session.status !== "active") {
            return session ? session.duration : 0;
        }

        return Math.max(0, Math.floor((now.getTime() - new Date(session.startTime).getTime()) / 1000));
    }

    function formatDuration(totalSeconds) {
        const seconds = Math.max(0, totalSeconds || 0);
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);

        if (hours) {
            return `${hours}h ${minutes}m`;
        }

        if (minutes) {
            return `${minutes}m`;
        }

        return "<1m";
    }

    function createHistoryEntry(session, endTime) {
        const endedAt = endTime || new Date().toISOString();
        const duration = Math.max(0, Math.floor((new Date(endedAt).getTime() - new Date(session.startTime).getTime()) / 1000));

        return {
            id: `${session.id}-${Date.now()}`,
            session: session.name,
            sessionId: session.id,
            start: session.startTime,
            end: endedAt,
            duration,
            completion: getSessionCompletion(session)
        };
    }

    window.LiveOSSessions = {
        builtIns: BUILT_IN_SESSIONS,
        createSession,
        createHistoryEntry,
        getProgressRatio,
        getSessionCompletion,
        getElapsedSeconds,
        formatDuration
    };
})();
