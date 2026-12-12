(function () {
    const { elements } = window.LiveOSRender;
    const resetLocalData = document.querySelector("[data-reset-local]");
    const addTodoButton = document.querySelector("[data-add-todo]");
    const todoForm = document.querySelector("[data-todo-form]");
    const todoInput = document.querySelector("[data-todo-input]");
    const cancelTodoButton = document.querySelector("[data-cancel-todo]");
    const noteForm = document.querySelector("[data-note-form]");
    const noteInput = document.querySelector("[data-note-input]");
    const cancelNoteButton = document.querySelector("[data-cancel-note]");
    const reviewPanel = document.querySelector("[data-review-panel]");
    const reviewForm = document.querySelector("[data-review-form]");
    const reviewNote = document.querySelector("[data-review-note]");
    const cancelReviewButton = document.querySelector("[data-cancel-review]");
    const openHistoryButtons = document.querySelectorAll("[data-open-history]");
    const historyDrawer = document.querySelector("[data-history-drawer]");
    const historyPanel = document.querySelector("[data-history-panel]");
    const historyBackdrop = document.querySelector("[data-history-backdrop]");
    const closeHistoryButton = document.querySelector("[data-close-history]");
    const exportDataButton = document.querySelector("[data-export-data]");
    const importDataButton = document.querySelector("[data-import-data]");
    const historyFeedback = document.querySelector("[data-history-feedback]");
    const focusableSelector = "button, [href], input, textarea, select, [tabindex]:not([tabindex='-1'])";
    let historyPreviousFocus = null;
    let feedbackTimer;
    let transitionTimer;
    let elapsedTimer;
    let clockTimeout;
    let clockInterval;

    function animateSessionTransition() {
        elements.home.classList.remove("is-session-transitioning");
        window.clearTimeout(transitionTimer);

        requestAnimationFrame(() => {
            elements.home.classList.add("is-session-transitioning");
            transitionTimer = window.setTimeout(() => {
                elements.home.classList.remove("is-session-transitioning");
            }, 220);
        });
    }

    function focusSessionButton(sessionId) {
        requestAnimationFrame(() => {
            const button = Array.from(elements.sessionMenu.querySelectorAll("[data-session-id]"))
                .find((item) => item.dataset.sessionId === sessionId);

            if (button) {
                button.focus();
            }
        });
    }

    function openTodoForm() {
        todoForm.hidden = false;
        todoInput.focus();
    }

    function closeTodoForm() {
        todoForm.hidden = true;
        todoInput.value = "";
    }

    function openNoteForm() {
        noteForm.hidden = false;
        noteInput.focus();
    }

    function closeNoteForm() {
        noteForm.hidden = true;
        noteInput.value = "";
    }

    function openReviewPanel() {
        const activeSession = window.state.activeSession;

        if (!activeSession || activeSession.status !== "active") {
            return;
        }

        reviewPanel.hidden = false;
        reviewNote.value = "";
        const completedOption = reviewForm.querySelector("[name='session-review'][value='Completed']");

        if (completedOption) {
            completedOption.checked = true;
        }

        requestAnimationFrame(() => {
            reviewForm.querySelector("[name='session-review']:checked").focus();
        });
    }

    function closeReviewPanel() {
        reviewPanel.hidden = true;
        reviewNote.value = "";
    }

    function getHistoryFocusableElements() {
        return Array.from(historyPanel.querySelectorAll(focusableSelector))
            .filter((node) => !node.disabled && node.offsetParent !== null);
    }

    function openHistoryDrawer() {
        historyPreviousFocus = document.activeElement;
        window.LiveOSRender.renderHistoryDrawer();
        historyDrawer.hidden = false;
        historyFeedback.textContent = "";

        requestAnimationFrame(() => {
            closeHistoryButton.focus();
        });
    }

    function closeHistoryDrawer() {
        historyDrawer.hidden = true;
        historyFeedback.textContent = "";

        if (historyPreviousFocus && typeof historyPreviousFocus.focus === "function") {
            historyPreviousFocus.focus();
        }
    }

    function trapHistoryFocus(event) {
        if (historyDrawer.hidden || event.key !== "Tab") {
            return;
        }

        const focusable = getHistoryFocusableElements();

        if (!focusable.length) {
            return;
        }

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        }

        if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    }

    function startTodoEdit(button) {
        const row = button.closest(".todo-row");
        const todoId = button.dataset.editTodo;
        const currentLabel = button.textContent.trim();
        const form = document.createElement("form");
        const input = document.createElement("input");
        const saveButton = document.createElement("button");
        let committed = false;

        function commitEdit() {
            if (committed) {
                return;
            }

            committed = true;
            const saved = window.LiveOSState.editTodo(todoId, input.value);

            if (saved) {
                showFeedback("Todo updated");
                return;
            }

            window.LiveOSRender.render(window.state);
            showFeedback("Todo unchanged");
        }

        form.className = "todo-edit-form";
        form.dataset.todoEditForm = "";
        form.dataset.todoId = todoId;
        input.type = "text";
        input.maxLength = 90;
        input.value = currentLabel;
        input.setAttribute("aria-label", "Edit todo");
        saveButton.type = "submit";
        saveButton.textContent = "Save";

        form.append(input, saveButton);
        row.replaceChildren(form);

        form.addEventListener("submit", (event) => {
            event.preventDefault();
            commitEdit();
        });

        input.addEventListener("blur", () => {
            window.setTimeout(commitEdit, 0);
        });

        input.addEventListener("keydown", (event) => {
            if (event.key === "Escape") {
                committed = true;
                window.LiveOSRender.render(window.state);
                showFeedback("Todo edit cancelled");
            }
        });

        input.focus();
        input.select();
    }

    function exportLocalData() {
        const exportData = window.LiveOSState.getExportData();
        const blob = new Blob([JSON.stringify(exportData, null, 2)], {
            type: "application/json"
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "liveos-export.json";
        document.body.append(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        historyFeedback.textContent = "Export downloaded as liveos-export.json.";
    }

    function updateClock() {
        window.LiveOSState.refreshClock();
    }

    function scheduleClock() {
        window.clearTimeout(clockTimeout);
        window.clearInterval(clockInterval);
        updateClock();

        const now = new Date();
        const millisecondsUntilNextMinute = 60000 - ((now.getSeconds() * 1000) + now.getMilliseconds());

        clockTimeout = window.setTimeout(() => {
            updateClock();
            clockInterval = window.setInterval(updateClock, 60000);
        }, millisecondsUntilNextMinute || 60000);
    }

    function showFeedback(message) {
        window.LiveOSRender.showFeedback(message);
        window.clearTimeout(feedbackTimer);
        feedbackTimer = window.setTimeout(() => {
            window.LiveOSRender.showFeedback("Ready");
        }, 1400);
    }

    function selectSession(sessionId) {
        if (window.state.activeSession && window.state.activeSession.id === sessionId && window.state.activeSession.status === "active") {
            return;
        }

        animateSessionTransition();
        window.LiveOSState.startSession(sessionId);
        focusSessionButton(sessionId);
    }

    function registerServiceWorker() {
        if (!("serviceWorker" in navigator)) {
            return;
        }

        if (window.location.protocol !== "http:" && window.location.protocol !== "https:") {
            return;
        }

        navigator.serviceWorker.register("./service-worker.js")
            .catch(() => {
                return false;
            });
    }

    elements.quickLogActions.addEventListener("click", (event) => {
        const button = event.target.closest("[data-action-id]");

        if (!button) {
            return;
        }

        button.classList.add("is-confirming");
        window.setTimeout(() => {
            button.classList.remove("is-confirming");
        }, 160);

        if (button.dataset.actionId === "quick-note") {
            openNoteForm();
            showFeedback("Quick note ready");
            return;
        }

        if (button.dataset.actionId === "todo") {
            openTodoForm();
            showFeedback("Todo ready");
            return;
        }

        showFeedback(window.LiveOSState.handleQuickAction(button.dataset.actionId));
    });

    addTodoButton.addEventListener("click", () => {
        openTodoForm();
    });

    todoForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const todo = window.LiveOSState.addTodo(todoInput.value);

        if (!todo) {
            showFeedback("Todo is empty");
            return;
        }

        closeTodoForm();
        showFeedback("Todo added");
    });

    cancelTodoButton.addEventListener("click", () => {
        closeTodoForm();
    });

    noteForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const message = window.LiveOSState.saveQuickNote(noteInput.value);

        if (message === "Quick note is empty") {
            showFeedback(message);
            return;
        }

        closeNoteForm();
        showFeedback(message);
    });

    cancelNoteButton.addEventListener("click", () => {
        closeNoteForm();
    });

    openHistoryButtons.forEach((button) => {
        button.addEventListener("click", () => {
            openHistoryDrawer();
        });
    });

    closeHistoryButton.addEventListener("click", () => {
        closeHistoryDrawer();
    });

    historyBackdrop.addEventListener("click", () => {
        closeHistoryDrawer();
    });

    historyPanel.addEventListener("keydown", trapHistoryFocus);

    exportDataButton.addEventListener("click", () => {
        exportLocalData();
    });

    importDataButton.addEventListener("click", () => {
        const picker = document.createElement("input");
        picker.type = "file";
        picker.accept = ".json,application/json";
        picker.addEventListener("change", async () => {
            const file = picker.files[0];
            if (!file) return;
            try {
                if (file.size > 5 * 1024 * 1024) throw new Error("Backup exceeds the 5 MiB limit.");
                const raw = JSON.parse(await file.text());
                const { older } = window.LiveOSStorage.validateBackup(raw);
                const message = older
                    ? "Replace current local data? This older backup restores todos and session history; its active session, daily metrics, completed todos and quick logs will reset."
                    : "Replace current local data with this backup? Export your current data first if you need to keep it.";
                if (!window.confirm(message)) {
                    historyFeedback.textContent = "Import cancelled; existing data unchanged.";
                    return;
                }
                window.LiveOSStorage.restoreBackup(raw);
                window.location.reload();
            } catch (error) {
                historyFeedback.textContent = "Import failed: " + error.message;
            }
        }, { once: true });
        picker.click();
    });

    elements.sessionMenu.addEventListener("click", (event) => {
        const button = event.target.closest("[data-session-id]");

        if (!button) {
            return;
        }

        selectSession(button.dataset.sessionId);
    });

    elements.sessionMenu.addEventListener("keydown", (event) => {
        const keys = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"];

        if (!keys.includes(event.key)) {
            return;
        }

        const buttons = Array.from(elements.sessionMenu.querySelectorAll("[data-session-id]"));
        const focusedIndex = buttons.indexOf(document.activeElement);
        const selectedIndex = buttons.findIndex((button) => button.getAttribute("aria-checked") === "true");
        const currentIndex = focusedIndex >= 0 ? focusedIndex : Math.max(selectedIndex, 0);
        let nextIndex = currentIndex;

        if (event.key === "ArrowRight" || event.key === "ArrowDown") {
            nextIndex = (currentIndex + 1) % buttons.length;
        }

        if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
            nextIndex = (currentIndex - 1 + buttons.length) % buttons.length;
        }

        if (event.key === "Home") {
            nextIndex = 0;
        }

        if (event.key === "End") {
            nextIndex = buttons.length - 1;
        }

        event.preventDefault();
        selectSession(buttons[nextIndex].dataset.sessionId);
    });

    elements.todos.addEventListener("change", (event) => {
        const checkbox = event.target.closest("[data-todo-id]");

        if (!checkbox) {
            return;
        }

        window.LiveOSState.toggleTodo(checkbox.dataset.todoId);
    });

    elements.todos.addEventListener("click", (event) => {
        const editButton = event.target.closest("[data-edit-todo]");
        const button = event.target.closest("[data-delete-todo]");

        if (editButton) {
            startTodoEdit(editButton);
            return;
        }

        if (!button) {
            return;
        }

        window.LiveOSState.deleteTodo(button.dataset.deleteTodo);
        showFeedback("Todo deleted");
    });

    elements.sessionBanner.addEventListener("click", (event) => {
        const button = event.target.closest("[data-exit-session]");

        if (!button) {
            return;
        }

        openReviewPanel();
    });

    reviewForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const selectedReview = reviewForm.querySelector("[name='session-review']:checked");
        const status = selectedReview ? selectedReview.value : "Completed";

        animateSessionTransition();
        window.LiveOSState.exitSession({
            status,
            note: reviewNote.value.trim()
        });
        closeReviewPanel();
        showFeedback(`Session saved as ${status}`);
    });

    cancelReviewButton.addEventListener("click", () => {
        closeReviewPanel();
    });

    document.addEventListener("keydown", (event) => {
        if (event.key !== "Escape") {
            return;
        }

        if (!historyDrawer.hidden) {
            closeHistoryDrawer();
            return;
        }

        if (!reviewPanel.hidden) {
            closeReviewPanel();
            return;
        }

        if (!todoForm.hidden) {
            closeTodoForm();
        }

        if (!noteForm.hidden) {
            closeNoteForm();
        }
    });

    resetLocalData.addEventListener("click", () => {
        window.LiveOSState.clearAllData();
        window.location.reload();
    });

    window.LiveOSState.subscribe(window.LiveOSRender.render);
    scheduleClock();

    elapsedTimer = window.setInterval(() => {
        if (window.state.activeSession) {
            window.state.activeSession.duration = window.LiveOSSessions.getElapsedSeconds(window.state.activeSession, new Date());
        }

        window.LiveOSRender.renderSessionBanner(window.state);
    }, 1000);

    window.addEventListener("pagehide", () => {
        window.clearInterval(elapsedTimer);
        window.clearTimeout(clockTimeout);
        window.clearInterval(clockInterval);
    });

    registerServiceWorker();
})();
