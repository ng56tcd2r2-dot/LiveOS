(function () {
    "use strict";
    // Pure local state and action engine. No real devices, network, timers or credentials.
    const LIMIT = 100;
    const ids = new Set(window.LiveOSSessions.builtIns.map(x => x.id));
    const validId = id => id === null || ids.has(id);
    const defaults = { light: 0, climate: false, temperature: 25, audio: false };
    const scenes = Object.freeze({
        study: Object.freeze({light: 85, climate: true, temperature: 25, audio: false}),
        workout: Object.freeze({light: 100, climate: true, temperature: 24, audio: true}),
        entertainment: Object.freeze({light: 35, climate: true, temperature: 25, audio: true}),
        sleep: Object.freeze({light: 0, climate: true, temperature: 26, audio: false}),
        planning: Object.freeze({light: 70, climate: true, temperature: 25, audio: false})
    });
    const record = x => x && typeof x === "object" && !Array.isArray(x);
    const fail = message => { throw Error("Control: " + message); };
    const stamp = x => typeof x === "string" && Number.isFinite(Date.parse(x));
    const validValue = (key, value) => {
        if (key === "light") return Number.isInteger(value) && value >= 0 && value <= 100;
        if (key === "temperature") return Number.isInteger(value) && value >= 18 && value <= 30;
        if (key === "climate" || key === "audio") return typeof value === "boolean";
        return false;
    };
    function initial(activeId = null) {
        if (!validId(activeId)) fail("unknown state");
        return {version: 1, activeId, devices: {...defaults}, transitions: [], actions: []};
    }
    function hydrate(raw) {
        if (!record(raw) || raw.version !== 1 || !validId(raw.activeId) || !record(raw.devices)) fail("invalid snapshot");
        const devices = {};
        for (const key of Object.keys(defaults)) {
            if (!validValue(key, raw.devices[key])) fail("invalid device value");
            devices[key] = raw.devices[key];
        }
        if (!Array.isArray(raw.transitions) || raw.transitions.length > LIMIT || !Array.isArray(raw.actions) || raw.actions.length > LIMIT) fail("invalid history");
        const transitions = raw.transitions.map(t => {
            if (!record(t) || !validId(t.from) || !validId(t.to) || t.from === t.to || !stamp(t.at)) fail("invalid transition");
            return {from:t.from,to:t.to,at:t.at};
        });
        if (transitions.length && transitions[0].to !== raw.activeId) fail("history disagrees with active state");
        for (let i=1;i<transitions.length;i++) if (transitions[i-1].from !== transitions[i].to) fail("broken transition chain");
        const actions = raw.actions.map(a => {
            if (!record(a) || !validValue(a.device,a.from) || !validValue(a.device,a.to) || a.from === a.to || !stamp(a.at) || !["scene","manual"].includes(a.source)) fail("invalid action");
            return {device:a.device,from:a.from,to:a.to,at:a.at,source:a.source};
        });
        return {version:1,activeId:raw.activeId,devices,transitions,actions};
    }
    function execute(snapshot, commands, source, at) {
        const next = hydrate(snapshot);
        if (!Array.isArray(commands) || !["scene","manual"].includes(source) || !stamp(at)) fail("invalid action batch");
        // Validate the entire batch before applying any command.
        for (const c of commands) if (!record(c) || !validValue(c.device,c.value)) fail("invalid command");
        for (const c of commands) {
            const from = next.devices[c.device];
            if (from === c.value) continue;
            next.devices[c.device] = c.value;
            next.actions.unshift({device:c.device,from,to:c.value,at,source});
        }
        next.actions = next.actions.slice(0,LIMIT);
        return next;
    }
    function applyScene(snapshot, id, at = new Date().toISOString()) {
        if (!ids.has(id) || !scenes[id]) fail("unknown scene");
        return execute(snapshot,Object.entries(scenes[id]).map(([device,value])=>({device,value})),"scene",at);
    }
    function transition(snapshot, target, at = new Date().toISOString()) {
        const next = hydrate(snapshot);
        if (!validId(target) || !stamp(at)) fail("invalid transition target or time");
        if (target === next.activeId) return next;
        next.transitions = [{from:next.activeId,to:target,at},...next.transitions].slice(0,LIMIT);
        next.activeId = target;
        // Leaving a state deliberately leaves the environment unchanged.
        return target === null ? next : applyScene(next,target,at);
    }
    function manual(snapshot, device, value, at = new Date().toISOString()) {
        return execute(snapshot,[{device,value}],"manual",at);
    }
    window.LiveOSControl = {initial,hydrate,transition,manual,applyScene,execute};
})();
