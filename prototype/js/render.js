(function () {
    const elements = {
        home: document.querySelector("[data-home]"),
        productName: document.querySelector("[data-product-name]"),
        reportTitle: document.querySelector("[data-report-title]"),
        activeSessionLabel: document.querySelector("[data-active-session-label]"),
        sessionSubtitle: document.querySelector("[data-session-subtitle]"),
        reportTime: document.querySelector("[data-report-time]"),
        reportDate: document.querySelector("[data-report-date]"),
        sessionBanner: document.querySelector("[data-session-banner]"),
        quickLogActions: document.querySelector("[data-quicklog-actions]"),
        recentNotes: document.querySelector("[data-recent-notes]"),
        logFeedback: document.querySelector("[data-log-feedback]"),
        sessionProgress: document.querySelector("[data-session-progress]"),
        todos: document.querySelector("[data-todos]"),
        todoProgress: document.querySelector("[data-todo-progress]"),
        todaySummary: document.querySelector("[data-today-summary]"),
        sessionMenu: document.querySelector("[data-session-menu]"),
        historySessions: document.querySelector("[data-history-sessions]"),
        historyLogs: document.querySelector("[data-history-logs]"),
        historyNotes: document.querySelector("[data-history-notes]"),
        moduleEyebrows: document.querySelectorAll("[data-module-eyebrow]"),
        moduleTitles: document.querySelectorAll("[data-module-title]")
    };

    function escapeHTML(value) {
        return String(value)
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;")
            .replaceAll('"', "&quot;")
            .replaceAll("'", "&#039;");
    }

    function formatProgressValue(item) {
        if (item.unit === "min") {
            return `${item.current} / ${item.target} min`;
        }

        if (item.unit === "%") {
            return `${item.current}% / ${item.target}%`;
        }

        if (item.unit) {
            return `${item.current} / ${item.target} ${item.unit}`;
        }

        return `${item.current} / ${item.target}`;
    }

    function formatDate(value) {
        if (!value) {
            return "No date";
        }

        return new Date(value).toLocaleDateString(undefined, {
            month: "short",
            day: "numeric"
        });
    }

    function formatTime(value) {
        if (!value) {
            return "No time";
        }

        return new Date(value).toLocaleTimeString(undefined, {
            hour: "numeric",
            minute: "2-digit"
        });
    }

    function formatLogType(type) {
        return String(type || "Log")
            .replace(/([A-Z])/g, " $1")
            .replace(/-/g, " ")
            .replace(/\b\w/g, (letter) => letter.toUpperCase());
    }

    function getQuickLogValue(log) {
        if (log.type === "note" && log.payload && log.payload.note) {
            return `Quick Note: ${log.payload.note}`;
        }

        if (log.type === "todo" && log.payload && log.payload.todo) {
            return `Todo created: ${log.payload.todo}`;
        }

        if (log.type === "water" && log.payload && log.payload.amount) {
            return `Water +${log.payload.amount}ml`;
        }

        return log.label || formatLogType(log.type);
    }

    function renderModuleHeaders(currentState) {
        elements.moduleEyebrows.forEach((node) => {
            node.textContent = currentState.modules[node.dataset.moduleEyebrow].eyebrow;
        });

        elements.moduleTitles.forEach((node) => {
            const moduleKey = node.dataset.moduleTitle;
            const hasActiveSession = currentState.activeSession && currentState.activeSession.status === "active";

            node.textContent = moduleKey === "stageBars" && !hasActiveSession
                ? "Daily Progress"
                : currentState.modules[moduleKey].title;
        });
    }

    function renderDailyReport(currentState) {
        const session = currentState.activeSession;

        document.body.dataset.activeSession = session ? session.id : "none";
        elements.productName.textContent = currentState.dailyReport.product;
        elements.reportTitle.textContent = currentState.dailyReport.title;
        elements.activeSessionLabel.textContent = session ? `${session.icon} ${session.name}` : "No Session";
        elements.sessionSubtitle.textContent = session && session.status === "active"
            ? session.description
            : "Choose a state to begin.";
        renderClock(currentState);
    }

    function renderClock(currentState) {
        elements.reportTime.textContent = currentState.dailyReport.time;
        elements.reportTime.setAttribute("datetime", currentState.dailyReport.timeValue);
        elements.reportDate.textContent = currentState.dailyReport.dateLabel;
        elements.reportDate.setAttribute("datetime", currentState.dailyReport.dateValue);
    }

    function renderSessionBanner(currentState) {
        const session = currentState.activeSession;

        if (!session || session.status !== "active") {
            elements.sessionBanner.innerHTML = `<div class="session-banner-copy">
                <p class="eyebrow">Current Session</p>
                <h2>No active session</h2>
                <p>Select a life state to begin.</p>
            </div>
            <button class="exit-session" type="button" disabled>Exit Session</button>`;
            return;
        }

        const elapsedSeconds = window.LiveOSSessions.getElapsedSeconds(session, new Date());
        const completion = window.LiveOSSessions.getSessionCompletion(session);

        elements.sessionBanner.innerHTML = `<div class="session-banner-copy">
            <p class="eyebrow">Current Session</p>
            <h2>${escapeHTML(session.icon)} ${escapeHTML(session.name)}</h2>
            <p>${escapeHTML(session.description)}</p>
        </div>
        <dl class="session-stats" aria-label="Session status">
            <div>
                <dt>Elapsed</dt>
                <dd data-session-elapsed>${escapeHTML(window.LiveOSSessions.formatDuration(elapsedSeconds))}</dd>
            </div>
            <div>
                <dt>Progress</dt>
                <dd>${completion}%</dd>
            </div>
        </dl>
        <button class="exit-session" type="button" data-exit-session>Exit Session</button>`;
    }

    function renderElapsed(currentState) {
        const node = elements.sessionBanner.querySelector("[data-session-elapsed]");
        if (node && currentState.activeSession) node.textContent = window.LiveOSSessions.formatDuration(window.LiveOSSessions.getElapsedSeconds(currentState.activeSession,new Date()));
    }

    function renderQuickActions(currentState) {
        const actions = window.LiveOSState.getAvailableQuickActions();

        elements.quickLogActions.innerHTML = actions
            .map((action) => (
                `<button class="icon-button" type="button" data-action-id="${escapeHTML(action.id)}" aria-label="${escapeHTML(action.ariaLabel)}">
                    <span class="icon" aria-hidden="true">${escapeHTML(action.icon)}</span>
                    <span>${escapeHTML(action.label)}</span>
                </button>`
            ))
            .join("");
    }

    function renderRecentNotes() {
        const notes = window.LiveOSState.getRecentQuickNotes();

        if (!notes.length) {
            elements.recentNotes.innerHTML = "";
            return;
        }

        elements.recentNotes.innerHTML = `<p>Recent notes</p>
            <ul>
                ${notes.map((note) => `<li>${escapeHTML(note.payload.note)}</li>`).join("")}
            </ul>`;
    }

    function renderSessionProgress(currentState) {
        const progressItems = window.LiveOSState.getProgressItems();

        elements.sessionProgress.innerHTML = progressItems
            .map((item) => {
                const ratio = window.LiveOSSessions.getProgressRatio(item);
                const percent = Math.round(ratio * 100);

                return `<article class="bar-row">
                    <div class="bar-copy">
                        <h3>${escapeHTML(item.label)}</h3>
                        <p>${escapeHTML(formatProgressValue(item))}</p>
                    </div>
                    <div class="progress" aria-label="${escapeHTML(item.label)} progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}" role="progressbar">
                        <span class="progress-fill" style="--progress-value: ${ratio.toFixed(2)}"></span>
                    </div>
                </article>`;
            })
            .join("");
    }

    function renderTodaySummary() {
        const summary = window.LiveOSState.getTodaySummary();

        elements.todaySummary.innerHTML = `<span>
            <strong>${escapeHTML(summary.water)}</strong>
            <small>${escapeHTML(summary.waterUnit)} water</small>
        </span>
        <span>
            <strong>${escapeHTML(summary.caffeine)}</strong>
            <small>${escapeHTML(summary.caffeineUnit)} caffeine</small>
        </span>
        <span>
            <strong>${escapeHTML(summary.completedTodos)}</strong>
            <small>todos done</small>
        </span>
        <span>
            <strong>${escapeHTML(summary.sessionsCompletedToday)}</strong>
            <small>sessions done</small>
        </span>`;
    }

    function renderTodos(currentState) {
        const sessionTodos = window.LiveOSState.getTodayTodos();
        const progress = window.LiveOSState.getTodoProgress();
        const hasActiveSession = currentState.activeSession && currentState.activeSession.status === "active";

        elements.todoProgress.textContent = `${progress.completed}/${progress.total} complete`;

        if (!sessionTodos.length) {
            elements.todos.innerHTML = `<li><p class="empty-state">${hasActiveSession ? "No tasks for this session yet." : "No tasks yet. Add one when something needs action."}</p></li>`;
            return;
        }

        elements.todos.innerHTML = sessionTodos
            .map((todo) => {
                const checked = todo.completed ? "checked" : "";

                return `<li>
                    <div class="todo-row${todo.completed ? " is-completed" : ""}">
                        <label class="todo-check">
                            <input type="checkbox" data-todo-id="${escapeHTML(todo.id)}" ${checked} aria-label="Complete ${escapeHTML(todo.label)}" />
                            <span class="sr-only">Complete ${escapeHTML(todo.label)}</span>
                        </label>
                        <button class="todo-edit-trigger" type="button" data-edit-todo="${escapeHTML(todo.id)}" aria-label="Edit ${escapeHTML(todo.label)}">${escapeHTML(todo.label)}</button>
                        <button class="delete-todo" type="button" data-delete-todo="${escapeHTML(todo.id)}" aria-label="Delete ${escapeHTML(todo.label)}">&times;</button>
                    </div>
                </li>`;
            })
            .join("");
    }

    function renderHistorySessions() {
        const sessions = window.LiveOSState.getRecentSessions(8);

        if (!sessions.length) {
            elements.historySessions.innerHTML = `<p class="empty-state">No history yet.</p>`;
            return;
        }

        elements.historySessions.innerHTML = sessions
            .map((entry) => {
                const review = entry.review || {};
                const status = review.status || "Completed";
                const note = review.note ? `<p class="history-note">${escapeHTML(review.note)}</p>` : "";

                return `<article class="history-entry">
                    <div>
                        <h4>${escapeHTML(entry.session || "Session")}</h4>
                        <p>${escapeHTML(formatDate(entry.start))} / ${escapeHTML(formatTime(entry.start))} / ${escapeHTML(window.LiveOSSessions.formatDuration(entry.duration))}</p>
                    </div>
                    <span class="history-status">${escapeHTML(status)}</span>
                    ${note}
                </article>`;
            })
            .join("");
    }

    function renderHistoryLogs() {
        const logs = window.LiveOSState.getRecentQuickLogs(12);

        if (!logs.length) {
            elements.historyLogs.innerHTML = `<p class="empty-state">No history yet.</p>`;
            return;
        }

        elements.historyLogs.innerHTML = logs
            .map((log) => (
                `<article class="history-entry compact">
                    <div>
                        <h4>${escapeHTML(formatLogType(log.type))}</h4>
                        <p>${escapeHTML(getQuickLogValue(log))}</p>
                    </div>
                    <time datetime="${escapeHTML(log.createdAt || "")}">${escapeHTML(formatDate(log.createdAt))} · ${escapeHTML(formatTime(log.createdAt))}</time>
                </article>`
            ))
            .join("");
    }

    function renderHistoryNotes() {
        const notes = window.LiveOSState.getRecentQuickNotes(6);

        if (!notes.length) {
            elements.historyNotes.innerHTML = `<p class="empty-state">No history yet.</p>`;
            return;
        }

        elements.historyNotes.innerHTML = notes
            .map((note) => (
                `<article class="history-entry compact">
                    <div>
                        <h4>Quick Note</h4>
                        <p>${escapeHTML(note.payload.note)}</p>
                    </div>
                    <time datetime="${escapeHTML(note.createdAt || "")}">${escapeHTML(formatDate(note.createdAt))} · ${escapeHTML(formatTime(note.createdAt))}</time>
                </article>`
            ))
            .join("");
    }

    function renderHistoryDrawer() {
        renderHistorySessions();
        renderHistoryLogs();
        renderHistoryNotes();
    }

    function renderSessionMenu(currentState) {
        const activeId = currentState.activeSession && currentState.activeSession.status === "active"
            ? currentState.activeSession.id
            : "";

        elements.sessionMenu.innerHTML = window.LiveOSSessions.builtIns
            .map((session) => {
                const selected = session.id === activeId;
                const className = selected ? "state-card is-selected" : "state-card";
                const checked = selected ? "true" : "false";
                const tabIndex = selected || (!activeId && session.id === "study") ? "0" : "-1";

                return `<button class="${className}" type="button" role="radio" aria-checked="${checked}" tabindex="${tabIndex}" data-session-id="${escapeHTML(session.id)}">
                    <span aria-hidden="true">${escapeHTML(session.icon)}</span>
                    <span>${escapeHTML(session.name)}</span>
                </button>`;
            })
            .join("");
    }

    function render(currentState) {
        renderModuleHeaders(currentState);
        renderDailyReport(currentState);
        renderSessionBanner(currentState);
        renderQuickActions(currentState);
        renderRecentNotes();
        renderSessionProgress(currentState);
        renderTodaySummary();
        renderTodos(currentState);
        renderSessionMenu(currentState);
        renderHistoryDrawer();
    }

    function showFeedback(message) {
        elements.logFeedback.textContent = message;
    }

    window.LiveOSRender = {
        elements,
        render,
        renderSessionBanner,
        renderElapsed,
        renderClock,
        renderHistoryDrawer,
        showFeedback
    };
})();
