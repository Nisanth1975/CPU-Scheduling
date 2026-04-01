// script.js - CPU Scheduling Simulator

// Utility functions for validation and DOM manipulation
function createElement(tag, attrs = {}) {
    const el = document.createElement(tag);
    for (let key in attrs) {
        if (key === 'text') {
            el.textContent = attrs[key];
        } else {
            el.setAttribute(key, attrs[key]);
        }
    }
    return el;
}

// State for storing process entries
let processList = [];

// DOM references
const processTableBody = document.querySelector('#process-table tbody');
const addProcessBtn = document.getElementById('add-process');
const calculateBtn = document.getElementById('calculate');
const resetBtn = document.getElementById('reset');
const algorithmSelect = document.getElementById('algorithm');
const quantumContainer = document.getElementById('quantum-container');
const quantumInput = document.getElementById('quantum');
const outputTable = document.getElementById('output-table');
const outputBody = outputTable.querySelector('tbody');
const metricsDiv = document.getElementById('metrics');
const avgWTSpan = document.getElementById('avg-wt');
const avgTTSpan = document.getElementById('avg-tt');
const ganttContainer = document.getElementById('gantt-container');

// Add a new empty row for process input
function addProcessRow() {
    const row = document.createElement('tr');
    row.innerHTML = `
        <td><input type="text" class="pid" /></td>
        <td><input type="number" class="arrival" min="0" /></td>
        <td><input type="number" class="burst" min="1" /></td>
        <td><input type="number" class="priority" min="0" /></td>
        <td><button class="remove">Remove</button></td>
    `;
    row.querySelector('.remove').addEventListener('click', () => {
        row.remove();
    });
    processTableBody.appendChild(row);
}

// Convert table rows to processList array
function gatherProcesses() {
    processList = [];
    const rows = processTableBody.querySelectorAll('tr');
    rows.forEach(r => {
        const pid = r.querySelector('.pid').value.trim();
        const arrival = parseInt(r.querySelector('.arrival').value, 10);
        const burst = parseInt(r.querySelector('.burst').value, 10);
        const priority = parseInt(r.querySelector('.priority').value, 10);

        if (pid && !isNaN(arrival) && !isNaN(burst) && !isNaN(priority)) {
            processList.push({ pid, arrival, burst, priority });
        }
    });
}

// Validation to ensure inputs are reasonable
function validate() {
    if (processList.length === 0) {
        alert('Please add at least one process.');
        return false;
    }
    for (let p of processList) {
        if (p.arrival < 0 || p.burst <= 0) {
            alert('Arrival time must be >= 0 and burst time > 0');
            return false;
        }
    }
    if (algorithmSelect.value === 'rr') {
        const q = parseInt(quantumInput.value, 10);
        if (isNaN(q) || q <= 0) {
            alert('Please enter a valid time quantum.');
            return false;
        }
    }
    return true;
}

// Calculation functions for each algorithm
function calculateFCFS(list) {
    // sort by arrival
    const arr = [...list].sort((a, b) => a.arrival - b.arrival);
    let time = 0;
    const result = [];
    arr.forEach(p => {
        if (time < p.arrival) time = p.arrival;
        time += p.burst;
        result.push({
            ...p,
            completion: time,
            turnaround: time - p.arrival,
            waiting: time - p.arrival - p.burst
        });
    });
    return result;
}

function calculateSJF(list) {
    const arr = [...list].map(p => ({ ...p }));
    let time = 0;
    const result = [];

    while (arr.length > 0) {
        // find available processes
        const available = arr.filter(p => p.arrival <= time);
        if (available.length === 0) {
            time = arr[0].arrival;
            continue;
        }
        available.sort((a, b) => a.burst - b.burst);
        const p = available[0];
        time += p.burst;
        result.push({
            ...p,
            completion: time,
            turnaround: time - p.arrival,
            waiting: time - p.arrival - p.burst
        });
        arr.splice(arr.indexOf(p), 1);
    }
    return result;
}

function calculatePriority(list) {
    const arr = [...list].map(p => ({ ...p }));
    let time = 0;
    const result = [];

    while (arr.length > 0) {
        const available = arr.filter(p => p.arrival <= time);
        if (available.length === 0) {
            time = arr[0].arrival;
            continue;
        }
        available.sort((a, b) => a.priority - b.priority);
        const p = available[0];
        time += p.burst;
        result.push({
            ...p,
            completion: time,
            turnaround: time - p.arrival,
            waiting: time - p.arrival - p.burst
        });
        arr.splice(arr.indexOf(p), 1);
    }
    return result;
}

function calculateRR(list, quantum) {
    const arr = [...list].map(p => ({ ...p, remaining: p.burst }));
    let time = 0;
    const result = [];
    const queue = [];

    // sort by arrival initially
    arr.sort((a, b) => a.arrival - b.arrival);

    while (arr.length > 0 || queue.length > 0) {
        if (queue.length === 0) {
            time = Math.max(time, arr[0].arrival);
            queue.push(arr.shift());
        }
        const current = queue.shift();
        const exec = Math.min(quantum, current.remaining);
        time += exec;
        current.remaining -= exec;

        // add newly arrived
        while (arr.length > 0 && arr[0].arrival <= time) {
            queue.push(arr.shift());
        }

        if (current.remaining > 0) {
            queue.push(current);
        } else {
            result.push({
                ...current,
                completion: time,
                turnaround: time - current.arrival,
                waiting: time - current.arrival - current.burst
            });
        }
    }
    return result;
}

// Render output tables and gantt chart
function renderResults(results) {
    outputBody.innerHTML = '';
    ganttContainer.innerHTML = '';

    let totalWT = 0;
    let totalTT = 0;

    results.forEach(p => {
        const row = createElement('tr');
        row.innerHTML = `
            <td>${p.pid}</td>
            <td>${p.arrival}</td>
            <td>${p.burst}</td>
            <td>${p.priority}</td>
            <td>${p.completion}</td>
            <td>${p.turnaround}</td>
            <td>${p.waiting}</td>
        `;
        outputBody.appendChild(row);
        totalWT += p.waiting;
        totalTT += p.turnaround;

        // Gantt bar
        const bar = createElement('div', { class: 'gantt-bar', text: p.pid });
        const width = p.burst * 20; // scale factor
        bar.style.width = `${width}px`;
        bar.style.background = `hsl(${Math.random() * 360}, 70%, 50%)`;
        ganttContainer.appendChild(bar);
    });

    const n = results.length;
    avgWTSpan.textContent = (totalWT / n).toFixed(2);
    avgTTSpan.textContent = (totalTT / n).toFixed(2);

    outputTable.classList.remove('hidden');
    metricsDiv.classList.remove('hidden');
    ganttContainer.classList.remove('hidden');
}

// Event handlers
algorithmSelect.addEventListener('change', () => {
    if (algorithmSelect.value === 'rr') {
        quantumContainer.classList.remove('hidden');
    } else {
        quantumContainer.classList.add('hidden');
    }
});

addProcessBtn.addEventListener('click', () => {
    addProcessRow();
});

calculateBtn.addEventListener('click', () => {
    gatherProcesses();
    if (!validate()) return;

    let results;
    switch (algorithmSelect.value) {
        case 'fcfs':
            results = calculateFCFS(processList);
            break;
        case 'sjf':
            results = calculateSJF(processList);
            break;
        case 'priority':
            results = calculatePriority(processList);
            break;
        case 'rr':
            results = calculateRR(processList, parseInt(quantumInput.value, 10));
            break;
    }
    renderResults(results);
});

resetBtn.addEventListener('click', () => {
    processTableBody.innerHTML = '';
    outputBody.innerHTML = '';
    ganttContainer.innerHTML = '';
    outputTable.classList.add('hidden');
    metricsDiv.classList.add('hidden');
    quantumInput.value = '';
    avgWTSpan.textContent = '0';
    avgTTSpan.textContent = '0';
});

// initialize with one row
addProcessRow();
