// Copyright (c) Microsoft Corporation.
// Licensed under the MIT License.

import init, { Engine } from './regorus/bindings/wasm/pkg/regorusjs';
import { levels, BLANK_POLICY } from './levels.js';
import { attachHighlighter, highlightJson } from './highlight.js';

// --- State ---
let currentLevelIndex = 0;
let selectedIndex = 0;
let notices = null;        // deny messages per traveler (deny-mode levels)
let verdicts = null;       // policy's allow/deny per traveler for the latest Evaluate; null when stale or not yet run
let revealed = false;      // belts (ground truth) show once the level has been evaluated
let attempts = 0;
let policy = BLANK_POLICY;
let regorusReady = false;

// --- DOM ---
const policyWindow   = document.getElementById("rego-policy");
const inputWindow    = document.getElementById("json-input");
const outputWindow   = document.getElementById("evaluation-output");
const evaluateButton = document.getElementById("evaluate-button");
const nextButton     = document.getElementById("next-button");
const levelDay       = document.getElementById("level-day");
const levelTitle     = document.getElementById("level-title");
const briefingText   = document.getElementById("briefing-text");
const briefingTitle  = document.getElementById("briefing-title");
const travelerName   = document.getElementById("traveler-name");
const travelerProg   = document.getElementById("traveler-progress");
const scoreDisplay   = document.getElementById("score-display");
const lineEl         = document.getElementById("line");
const noticeEl       = document.getElementById("notice");
const noticeTitle    = document.getElementById("notice-title");
const noticeList     = document.getElementById("notice-list");

const refreshHighlight = attachHighlighter(policyWindow, document.getElementById("rego-highlight"));
const refreshJsonHighlight = attachHighlighter(inputWindow, document.getElementById("json-highlight"), highlightJson);

// --- Tab key in policy editor: insert 4 spaces ---
const TAB = '    ';
policyWindow.onkeydown = function(e) {
    if (e.key === 'Tab' && !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey) {
        e.preventDefault();
        // execCommand keeps the browser's undo stack; fall back if unavailable.
        if (!document.execCommand('insertText', false, TAB)) {
            this.setRangeText(TAB, this.selectionStart, this.selectionEnd, 'end');
            this.dispatchEvent(new Event('input'));
        }
    }
};

// Editing the policy makes the last run stale: clear verdicts and require another Evaluate.
policyWindow.addEventListener('input', (e) => {
    policy = e.target.value;
    if (verdicts) {
        verdicts = null;
        notices = null;
        nextButton.style.display = "none";
        setOutput("Policy changed. Evaluate again.", "");
        renderLine();
        updateScore();
        renderTravelerBar();
        renderNotice();
    }
});

// --- Helpers ---
function currentLevel()    { return levels[currentLevelIndex]; }
function currentTraveler() { return currentLevel().travelers[selectedIndex]; }

function setOutput(text, cls) {
    outputWindow.textContent = text;
    outputWindow.className   = cls;
}

function correctCount() {
    return currentLevel().travelers.filter((t, i) => verdicts[i] === t.shouldPass).length;
}

function updateScore() {
    const total = currentLevel().travelers.length;
    scoreDisplay.textContent = `Score: ${verdicts ? correctCount() : 0} / ${total}`;
}

function renderTravelerBar() {
    const level = currentLevel();
    const t = currentTraveler();
    travelerName.textContent = t.name;
    if (!verdicts) {
        travelerProg.textContent = `${selectedIndex + 1} of ${level.travelers.length}`;
        return;
    }
    const verdict = verdicts[selectedIndex] ? "Admitted" : "Denied";
    travelerProg.textContent = verdicts[selectedIndex] === t.shouldPass
        ? `${verdict}, correct`
        : `${verdict}, should be ${t.shouldPass ? "admitted" : "denied"}`;
}

function renderNotice() {
    const show = verdicts && currentLevel().mode === "deny";
    noticeEl.hidden = !show;
    if (!show) return;
    const messages = notices[selectedIndex];
    noticeTitle.textContent = messages.length ? "Denial notice" : "No issues found";
    noticeList.textContent = "";
    messages.forEach(m => {
        const li = document.createElement("li");
        li.textContent = m;
        noticeList.appendChild(li);
    });
}

// --- The line ---
function buildLine() {
    lineEl.textContent = "";
    currentLevel().travelers.forEach((t, i) => {
        const person = document.createElement("button");
        person.type = "button";
        person.className = "person";
        person.innerHTML = '<span class="head"></span><span class="shirt"><span class="mark"></span><span class="belt"></span></span>';
        person.addEventListener("click", () => selectTraveler(i));
        lineEl.appendChild(person);
    });
    renderLine();
}

function renderLine() {
    const travelers = currentLevel().travelers;
    [...lineEl.children].forEach((el, i) => {
        const t = travelers[i];
        el.classList.toggle("selected", i === selectedIndex);
        el.setAttribute("aria-pressed", String(i === selectedIndex));
        el.dataset.belt = revealed ? (t.shouldPass ? "admit" : "deny") : "";
        el.dataset.result = verdicts ? (verdicts[i] === t.shouldPass ? "correct" : "wrong") : "";
        el.querySelector(".mark").textContent = verdicts ? (verdicts[i] === t.shouldPass ? "✓" : "✗") : "";
        el.setAttribute("aria-label", `${t.name}${revealed ? (t.shouldPass ? ", should be admitted" : ", should be denied") : ""}`);
        el.title = t.name;
    });
}

function selectTraveler(i) {
    selectedIndex = i;
    inputWindow.value = JSON.stringify(currentTraveler().input, null, 2);
    refreshJsonHighlight();
    renderTravelerBar();
    renderNotice();
    renderLine();
}

function loadLevel() {
    const level = currentLevel();
    levelDay.textContent = level.day;
    levelTitle.textContent = level.name;
    const [head, ...rest] = level.briefing.split('\n');
    briefingTitle.textContent = head;
    briefingText.textContent = rest.join('\n').trim();
    // Day 1 starts blank; later days build on the policy the player already wrote.
    policyWindow.value = policy;
    refreshHighlight();
    verdicts = null;
    notices = null;
    revealed = false;
    nextButton.style.display = "none";
    setOutput("", "");
    buildLine();
    updateScore();
    selectTraveler(0);
}

// --- Evaluate: run the policy against everyone in line ---
evaluateButton.addEventListener("click", function() {
    if (!regorusReady) return;

    const travelers = currentLevel().travelers;
    const engine = new Engine();
    const mode = currentLevel().mode;
    let results, messages;
    try {
        engine.addPolicy("tsa_policy.rego", policy);
        const runs = travelers.map(t => {
            engine.setInputJson(JSON.stringify(t.input));
            if (mode === "deny") {
                const denied = JSON.parse(engine.evalRule("data.tsa.deny"));
                return { allowed: denied.length === 0, messages: denied.map(String) };
            }
            return { allowed: JSON.parse(engine.evalRule("data.tsa.allow")) === true, messages: [] };
        });
        results = runs.map(r => r.allowed);
        messages = runs.map(r => r.messages);
    } catch(e) {
        const text = e.toString();
        if (mode === "deny" && text.includes("not a valid rule path")) {
            setOutput("No deny rule found. Today's policy uses `deny contains msg if { ... }`; see the directive.", "");
        } else {
            setOutput("Policy error:\n" + text, "");
        }
        return;
    }

    verdicts = results;
    notices = messages;
    revealed = true;
    attempts++;

    const correct = correctCount();
    const allCorrect = correct === travelers.length;
    const isLastLevel = currentLevelIndex === levels.length - 1;

    setOutput(
        allCorrect
            ? `All ${travelers.length} correct`
            : `${correct} of ${travelers.length} correct. Fix the policy and evaluate again.`,
        allCorrect ? "result-approved" : "result-denied");
    nextButton.textContent = isLastLevel ? "Finish" : "Next day →";
    nextButton.style.display = allCorrect ? "block" : "none";

    updateScore();
    renderLine();
    renderTravelerBar();
    renderNotice();
});

// --- Advance ---
nextButton.addEventListener("click", function() {
    if (currentLevelIndex < levels.length - 1) {
        currentLevelIndex++;
        loadLevel();
    } else {
        setOutput(`All ${levels.length} days complete! Evaluations used: ${attempts}`, "");
        nextButton.style.display = "none";
    }
});

// --- Init ---
async function start() {
    await init();
    regorusReady = true;
    loadLevel();
}

start().catch(e => console.error(e));
