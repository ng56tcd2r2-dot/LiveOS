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
    const importFile = document.querySelector("[data-import-file]");
    const importConfirm = document.querySelector("[data-import-confirm]");
    let pendingBackup = null;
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
        const ready = window.LiveOSState.refreshClock();
        window.LiveOSRender.renderClock(window.state);
        if (!ready || window.LiveOSStorage.isLocked()) showFeedback("Storage unavailable; restore a valid backup or check browser storage.");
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

        if (!window.LiveOSState.startSession(sessionId)) { showFeedback("State change failed; existing data retained"); return; }
        animateSessionTransition();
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
            showFeedback(todoInput.value.trim() ? "Todo not saved" : "Todo is empty");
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

        if (message !== "Quick note saved") {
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
        importFile.value = "";
        importFile.click();
    });

    importFile.addEventListener("change", async () => {
        const file = importFile.files[0];
        if (!file) return;
        try {
            if (file.size > 10 * 1024 * 1024) throw new Error("Backup exceeds the 10 MiB limit.");
            const raw = JSON.parse(await file.text());
            const { older } = window.LiveOSStorage.validateBackup(raw);
            const message = older
                ? "Replace current local data? This older backup restores todos, quick logs, session history and the simulated environment; its active session, daily metrics and todo completion will reset."
                : "Replace current local data with this backup? Export your current data first if you need to keep it.";
            pendingBackup = raw;
            importConfirm.querySelector("[data-import-confirm-message]").textContent = message;
            historyFeedback.textContent = "Backup validated. Confirm replacement to continue.";
            importConfirm.showModal();
        } catch (error) {
            historyFeedback.textContent = "Import failed: " + error.message;
        } finally {
            importFile.value = "";
        }
    });

    importConfirm.querySelector("[data-cancel-import]").addEventListener("click",()=>importConfirm.close("cancel"));
    importConfirm.addEventListener("cancel",event=>{event.preventDefault();importConfirm.close("cancel");});
    importConfirm.addEventListener("close",()=>{
        pendingBackup = null;
        if (importConfirm.returnValue === "cancel") historyFeedback.textContent = "Import cancelled; existing data unchanged.";
        importDataButton.focus();
    });
    importConfirm.querySelector("[data-confirm-import]").addEventListener("click",()=>{
        if (!pendingBackup) return;
        try {
            window.LiveOSStorage.restoreBackup(pendingBackup);
            importConfirm.close("saved");
            window.location.reload();
        } catch (error) {
            importConfirm.close("error");
            historyFeedback.textContent = "Import failed: " + error.message;
        }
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

        if (!window.LiveOSState.toggleTodo(checkbox.dataset.todoId)) { window.LiveOSRender.render(window.state); showFeedback("Todo change not saved"); }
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

        showFeedback(window.LiveOSState.deleteTodo(button.dataset.deleteTodo) ? "Todo deleted" : "Todo not deleted");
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
        if (!window.LiveOSState.exitSession({
            status,
            note: reviewNote.value.trim()
        })) { showFeedback("Session save failed; please try again"); return; }
        closeReviewPanel();
        showFeedback(`Session saved as ${status}`);
    });

    cancelReviewButton.addEventListener("click", () => {
        closeReviewPanel();
    });

    document.addEventListener("keydown", (event) => {
        if (event.key !== "Escape" || importConfirm.open) {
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
        if (!window.confirm("Delete all LiveOS local data? Export a backup first if needed.")) return;
        if (!window.LiveOSState.clearAllData()) { showFeedback("Reset failed; data unchanged"); return; }
        window.location.reload();
    });

    const environment = document.querySelector("[data-environment]");
    const environmentLauncher = document.querySelector("[data-open-environment]");
    const controlInputs = [...environment.querySelectorAll("[data-device]")];
    const environmentFeedback = environment.querySelector("[data-environment-feedback]");
    const labelFor = id => id === null ? "Idle" : (window.LiveOSSessions.builtIns.find(s=>s.id===id)?.name || id);
    function renderList(selector, values) {
        const list = environment.querySelector(selector);
        const items = (values.length ? values : ["No history yet."]).map(value => {
            const li = document.createElement("li");
            li.textContent = value;
            return li;
        });
        list.replaceChildren(...items);
    }
    function renderEnvironment(current) {
        const c = current.control;
        const reapply = environment.querySelector("[data-reapply-scene]");
        const exit = environment.querySelector("[data-leave-life-state]");
        environment.querySelector("[data-environment-state]").textContent = c ? "Life state: " + labelFor(c.activeId) : "Stored environment data is invalid. Export for recovery or restore a valid backup.";
        environmentLauncher.textContent = c ? "Environment · " + labelFor(c.activeId) : "Environment · Unavailable";
        for (const input of controlInputs) {
            input.disabled = !c;
            if (!c) continue;
            const v = c.devices[input.dataset.device];
            if (input.type === "checkbox") input.checked = v;
            else if (document.activeElement !== input || !environment.open) input.value = v;
        }
        reapply.disabled = !c || c.activeId === null;
        exit.disabled = !c || c.activeId === null || !!current.activeSession;
        if (!c) { renderList("[data-control-transitions]",[]); renderList("[data-control-actions]",[]); return; }
        environment.querySelector("[data-light-output]").textContent = c.devices.light + "%";
        environment.querySelector("[data-temperature-output]").textContent = c.devices.temperature + " °C";
        renderList("[data-control-transitions]",c.transitions.slice(0,8).map(t=>labelFor(t.from)+" → "+labelFor(t.to)+" · "+new Date(t.at).toLocaleString()));
        renderList("[data-control-actions]",c.actions.slice(0,8).map(a=>a.device+": "+a.from+" → "+a.to+" ("+a.source+")"));
    }
    function environmentAction(fn) {
        try { environmentFeedback.textContent = fn() ? "Saved locally (simulation only)." : "Not saved; previous state retained."; }
        catch (error) { environmentFeedback.textContent = "Not saved: " + error.message; }
        // Reset a focused slider after failed persistence as well.
        for (const input of controlInputs) {
            const c = window.state.control;
            if (c && input.type === "range") input.value = c.devices[input.dataset.device];
        }
        renderEnvironment(window.state);
    }
    environmentLauncher.addEventListener("click",()=>{ environmentFeedback.textContent=""; renderEnvironment(window.state); environment.showModal(); });
    environment.querySelector("[data-close-environment]").addEventListener("click",()=>environment.close());
    environment.addEventListener("close",()=>environmentLauncher.focus());
    for (const input of controlInputs) {
        input.addEventListener("change",()=>environmentAction(()=>window.LiveOSState.setVirtualDevice(input.dataset.device,input.type==="checkbox"?input.checked:Number(input.value))));
    }
    environment.querySelector("[data-reapply-scene]").addEventListener("click",()=>environmentAction(()=>window.LiveOSState.reapplyScene()));
    environment.querySelector("[data-leave-life-state]").addEventListener("click",()=>environmentAction(()=>window.LiveOSState.leaveLifeState()));
    window.LiveOSState.subscribe(window.LiveOSRender.render);
    window.LiveOSState.subscribe(renderEnvironment);
    scheduleClock();

    elapsedTimer = window.setInterval(() => {
        if (window.state.activeSession) {
            window.state.activeSession.duration = window.LiveOSSessions.getElapsedSeconds(window.state.activeSession, new Date());
        }

        window.LiveOSRender.renderElapsed(window.state);
    }, 1000);

    window.addEventListener("pageshow", scheduleClock);
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) scheduleClock();
    });

    registerServiceWorker();
})();
