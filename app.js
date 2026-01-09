// ===== State Management =====
let state = {
    currentDriver: null,
    currentMonth: new Date(),
    entries: [],
    expenses: [],
    filter: 'all'
};

// ===== LocalStorage Keys =====
const ENTRIES_KEY = 'taxiEntries';
const EXPENSES_KEY = 'taxiExpenses';

// ===== Initialize App =====
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    initTabs();
    initDriverSelection();
    initForms();
    initMonthNavigation();
    initFilters();
    initExport();
    setDefaultDate();
    updateUI();
});

// ===== Data Persistence =====
function loadData() {
    const savedEntries = localStorage.getItem(ENTRIES_KEY);
    const savedExpenses = localStorage.getItem(EXPENSES_KEY);

    if (savedEntries) {
        state.entries = JSON.parse(savedEntries);
    }
    if (savedExpenses) {
        state.expenses = JSON.parse(savedExpenses);
    }
}

function saveData() {
    localStorage.setItem(ENTRIES_KEY, JSON.stringify(state.entries));
    localStorage.setItem(EXPENSES_KEY, JSON.stringify(state.expenses));
}

// ===== Tab Navigation =====
function initTabs() {
    const tabs = document.querySelectorAll('.tab');
    const contents = document.querySelectorAll('.tab-content');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const targetId = tab.dataset.tab;

            tabs.forEach(t => t.classList.remove('active'));
            contents.forEach(c => c.classList.remove('active'));

            tab.classList.add('active');
            document.getElementById(targetId).classList.add('active');

            if (targetId === 'monthly') {
                renderEntriesTable();
                updateMonthlySummary();
            }
            if (targetId === 'expenses') {
                renderExpensesList();
            }
        });
    });
}

// ===== Driver Selection =====
function initDriverSelection() {
    const driverBtns = document.querySelectorAll('.driver-btn');
    const badge = document.getElementById('currentDriverBadge');

    driverBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const driver = btn.dataset.driver;
            state.currentDriver = driver;

            driverBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            badge.innerHTML = `<span class="driver-name">${driver}</span>`;
            badge.style.background = driver === 'Tahir'
                ? 'rgba(245, 158, 11, 0.3)'
                : 'rgba(6, 182, 212, 0.3)';
        });
    });
}

// ===== Set Default Date =====
function setDefaultDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('entryDate').value = today;
    document.getElementById('expenseDate').value = today;
}

// ===== Form Handling =====
function initForms() {
    const dailyForm = document.getElementById('dailyForm');
    const expensesForm = document.getElementById('expensesForm');

    // Auto-calculate on input change
    const incomeInputs = ['taxiMeter', 'fnApp', 'fnCard', 'fnCash', 'fnMeter', 'talixo', 'visaCxSb', 'propina', 'cashAmount'];
    incomeInputs.forEach(id => {
        const input = document.getElementById(id);
        if (input) {
            input.addEventListener('input', calculateTotals);
        }
    });

    // Daily form submit
    dailyForm.addEventListener('submit', (e) => {
        e.preventDefault();

        if (!state.currentDriver) {
            showToast('Please select a driver first! 👨‍✈️');
            return;
        }

        const entry = {
            id: Date.now(),
            date: document.getElementById('entryDate').value,
            driver: state.currentDriver,
            taxiMeter: parseFloat(document.getElementById('taxiMeter').value) || 0,
            fnApp: parseFloat(document.getElementById('fnApp').value) || 0,
            fnCard: parseFloat(document.getElementById('fnCard').value) || 0,
            fnCash: parseFloat(document.getElementById('fnCash').value) || 0,
            fnMeter: parseFloat(document.getElementById('fnMeter').value) || 0,
            talixo: parseFloat(document.getElementById('talixo').value) || 0,
            visaCxSb: parseFloat(document.getElementById('visaCxSb').value) || 0,
            propina: parseFloat(document.getElementById('propina').value) || 0,
            cash: parseFloat(document.getElementById('cashAmount').value) || 0,
            totalSale: 0,
            credit: 0,
            share55: 0,
            balance: 0
        };

        // Calculate totals
        entry.totalSale = entry.taxiMeter + entry.fnApp + entry.fnCard + entry.fnCash +
            entry.fnMeter + entry.talixo + entry.visaCxSb + entry.propina;
        entry.credit = entry.totalSale - entry.cash;
        entry.share55 = entry.totalSale * 0.55;
        entry.balance = entry.share55 - entry.cash;

        // Check if entry for same date and driver exists
        const existingIndex = state.entries.findIndex(
            e => e.date === entry.date && e.driver === entry.driver
        );

        if (existingIndex !== -1) {
            state.entries[existingIndex] = entry;
            showToast('Entry updated! ✅');
        } else {
            state.entries.push(entry);
            showToast('Entry saved! ✅');
        }

        saveData();
        dailyForm.reset();
        setDefaultDate();
        calculateTotals();
    });

    // Expenses form submit
    expensesForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const expense = {
            id: Date.now(),
            date: document.getElementById('expenseDate').value,
            type: document.getElementById('expenseType').value,
            amount: parseFloat(document.getElementById('expenseAmount').value) || 0,
            note: document.getElementById('expenseNote').value
        };

        state.expenses.push(expense);
        saveData();

        expensesForm.reset();
        setDefaultDate();
        renderExpensesList();
        showToast('Expense added! 💰');
    });
}

// ===== Calculate Totals =====
function calculateTotals() {
    const taxiMeter = parseFloat(document.getElementById('taxiMeter').value) || 0;
    const fnApp = parseFloat(document.getElementById('fnApp').value) || 0;
    const fnCard = parseFloat(document.getElementById('fnCard').value) || 0;
    const fnCash = parseFloat(document.getElementById('fnCash').value) || 0;
    const fnMeter = parseFloat(document.getElementById('fnMeter').value) || 0;
    const talixo = parseFloat(document.getElementById('talixo').value) || 0;
    const visaCxSb = parseFloat(document.getElementById('visaCxSb').value) || 0;
    const propina = parseFloat(document.getElementById('propina').value) || 0;
    const cash = parseFloat(document.getElementById('cashAmount').value) || 0;

    const totalSale = taxiMeter + fnApp + fnCard + fnCash + fnMeter + talixo + visaCxSb + propina;
    const credit = totalSale - cash;
    const share55 = totalSale * 0.55;
    const balance = share55 - cash;

    document.getElementById('creditAmount').value = credit.toFixed(2);
    document.getElementById('totalSale').textContent = `€${totalSale.toFixed(2)}`;
    document.getElementById('share55').textContent = `€${share55.toFixed(2)}`;
    document.getElementById('balance').textContent = `€${balance.toFixed(2)}`;
}

// ===== Month Navigation =====
function initMonthNavigation() {
    // Monthly tab navigation
    document.getElementById('prevMonth').addEventListener('click', () => {
        state.currentMonth.setMonth(state.currentMonth.getMonth() - 1);
        updateUI();
    });

    document.getElementById('nextMonth').addEventListener('click', () => {
        state.currentMonth.setMonth(state.currentMonth.getMonth() + 1);
        updateUI();
    });

    // Expenses tab navigation
    document.getElementById('prevExpMonth').addEventListener('click', () => {
        state.currentMonth.setMonth(state.currentMonth.getMonth() - 1);
        updateUI();
    });

    document.getElementById('nextExpMonth').addEventListener('click', () => {
        state.currentMonth.setMonth(state.currentMonth.getMonth() + 1);
        updateUI();
    });
}

// ===== Filter Buttons =====
function initFilters() {
    const filterBtns = document.querySelectorAll('.filter-btn');

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.filter = btn.dataset.filter;
            renderEntriesTable();
        });
    });
}

// ===== Update UI =====
function updateUI() {
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];
    const monthYear = `${monthNames[state.currentMonth.getMonth()]} ${state.currentMonth.getFullYear()}`;

    document.getElementById('currentMonth').textContent = monthYear;
    document.getElementById('currentExpMonth').textContent = monthYear;

    renderEntriesTable();
    updateMonthlySummary();
    renderExpensesList();
}

// ===== Render Entries Table =====
function renderEntriesTable() {
    const tbody = document.getElementById('entriesTable');
    const month = state.currentMonth.getMonth();
    const year = state.currentMonth.getFullYear();

    let filteredEntries = state.entries.filter(entry => {
        const entryDate = new Date(entry.date);
        const matchesMonth = entryDate.getMonth() === month && entryDate.getFullYear() === year;
        const matchesFilter = state.filter === 'all' || entry.driver === state.filter;
        return matchesMonth && matchesFilter;
    });

    // Sort by date
    filteredEntries.sort((a, b) => new Date(a.date) - new Date(b.date));

    if (filteredEntries.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: var(--text-muted);">No entries for this month</td></tr>';
        return;
    }

    tbody.innerHTML = filteredEntries.map(entry => {
        const date = new Date(entry.date);
        const dateStr = `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}`;
        const driverClass = entry.driver === 'Tahir' ? 'driver-tahir' : 'driver-riwazan';

        return `
            <tr>
                <td>${dateStr}</td>
                <td class="${driverClass}">${entry.driver}</td>
                <td>€${entry.totalSale.toFixed(2)}</td>
                <td>€${entry.cash.toFixed(2)}</td>
                <td>€${entry.share55.toFixed(2)}</td>
                <td>
                    <button class="delete-btn" onclick="deleteEntry(${entry.id})">🗑️</button>
                </td>
            </tr>
        `;
    }).join('');
}

// ===== Update Monthly Summary =====
function updateMonthlySummary() {
    const month = state.currentMonth.getMonth();
    const year = state.currentMonth.getFullYear();

    const monthEntries = state.entries.filter(entry => {
        const entryDate = new Date(entry.date);
        return entryDate.getMonth() === month && entryDate.getFullYear() === year;
    });

    const monthExpenses = state.expenses.filter(expense => {
        const expenseDate = new Date(expense.date);
        return expenseDate.getMonth() === month && expenseDate.getFullYear() === year;
    });

    const tahirTotal = monthEntries
        .filter(e => e.driver === 'Tahir')
        .reduce((sum, e) => sum + e.share55, 0);

    const riwazanTotal = monthEntries
        .filter(e => e.driver === 'Riwazan')
        .reduce((sum, e) => sum + e.share55, 0);

    const monthlyTotal = monthEntries.reduce((sum, e) => sum + e.totalSale, 0);
    const gastosTotal = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
    const netProfit = (tahirTotal + riwazanTotal) - gastosTotal;

    document.getElementById('tahirTotal').textContent = `€${tahirTotal.toFixed(2)}`;
    document.getElementById('riwazanTotal').textContent = `€${riwazanTotal.toFixed(2)}`;
    document.getElementById('monthlyTotal').textContent = `€${monthlyTotal.toFixed(2)}`;
    document.getElementById('netProfit').textContent = `€${netProfit.toFixed(2)}`;
    document.getElementById('totalGastos').textContent = `€${gastosTotal.toFixed(2)}`;
}

// ===== Render Expenses List =====
function renderExpensesList() {
    const list = document.getElementById('expensesList');
    const month = state.currentMonth.getMonth();
    const year = state.currentMonth.getFullYear();

    const monthExpenses = state.expenses.filter(expense => {
        const expenseDate = new Date(expense.date);
        return expenseDate.getMonth() === month && expenseDate.getFullYear() === year;
    });

    // Sort by date
    monthExpenses.sort((a, b) => new Date(b.date) - new Date(a.date));

    if (monthExpenses.length === 0) {
        list.innerHTML = '<p style="text-align: center; color: var(--text-muted);">No expenses for this month</p>';
        return;
    }

    list.innerHTML = monthExpenses.map(expense => {
        const date = new Date(expense.date);
        const dateStr = `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}`;

        return `
            <div class="expense-item">
                <div class="expense-info">
                    <span class="expense-type">${expense.type}</span>
                    <span class="expense-date">${dateStr} ${expense.note ? '- ' + expense.note : ''}</span>
                </div>
                <div style="display: flex; align-items: center; gap: 0.5rem;">
                    <span class="expense-amount">-€${expense.amount.toFixed(2)}</span>
                    <button class="delete-btn" onclick="deleteExpense(${expense.id})">🗑️</button>
                </div>
            </div>
        `;
    }).join('');

    updateMonthlySummary();
}

// ===== Delete Entry =====
function deleteEntry(id) {
    if (confirm('Delete this entry?')) {
        state.entries = state.entries.filter(e => e.id !== id);
        saveData();
        renderEntriesTable();
        updateMonthlySummary();
        showToast('Entry deleted! 🗑️');
    }
}

// ===== Delete Expense =====
function deleteExpense(id) {
    if (confirm('Delete this expense?')) {
        state.expenses = state.expenses.filter(e => e.id !== id);
        saveData();
        renderExpensesList();
        showToast('Expense deleted! 🗑️');
    }
}

// ===== Export to Excel =====
function initExport() {
    document.getElementById('exportExcel').addEventListener('click', exportToExcel);
}

function exportToExcel() {
    const month = state.currentMonth.getMonth();
    const year = state.currentMonth.getFullYear();
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];

    // Filter entries for current month
    const monthEntries = state.entries.filter(entry => {
        const entryDate = new Date(entry.date);
        return entryDate.getMonth() === month && entryDate.getFullYear() === year;
    }).sort((a, b) => new Date(a.date) - new Date(b.date));

    const monthExpenses = state.expenses.filter(expense => {
        const expenseDate = new Date(expense.date);
        return expenseDate.getMonth() === month && expenseDate.getFullYear() === year;
    });

    // Create entries data
    const entriesData = monthEntries.map(entry => ({
        'Date': entry.date,
        'Driver': entry.driver,
        'Taxi Meter': entry.taxiMeter,
        'FN App': entry.fnApp,
        'FN Card': entry.fnCard,
        'FN Cash': entry.fnCash,
        'FN Meter': entry.fnMeter,
        'Talixo': entry.talixo,
        'Visa Cx+Sb': entry.visaCxSb,
        'Propina': entry.propina,
        'Total Sale': entry.totalSale,
        'Cash': entry.cash,
        'Credit': entry.credit,
        '55% Share': entry.share55,
        'Balance': entry.balance
    }));

    // Create expenses data
    const expensesData = monthExpenses.map(expense => ({
        'Date': expense.date,
        'Type': expense.type,
        'Amount': expense.amount,
        'Note': expense.note || ''
    }));

    // Calculate summary
    const tahirTotal = monthEntries.filter(e => e.driver === 'Tahir').reduce((sum, e) => sum + e.share55, 0);
    const riwazanTotal = monthEntries.filter(e => e.driver === 'Riwazan').reduce((sum, e) => sum + e.share55, 0);
    const gastosTotal = monthExpenses.reduce((sum, e) => sum + e.amount, 0);

    const summaryData = [
        { 'Description': 'Tahir 55%', 'Amount': tahirTotal },
        { 'Description': 'Riwazan 55%', 'Amount': riwazanTotal },
        { 'Description': 'Total 55%', 'Amount': tahirTotal + riwazanTotal },
        { 'Description': 'Total Gastos', 'Amount': gastosTotal },
        { 'Description': 'Net Profit', 'Amount': (tahirTotal + riwazanTotal) - gastosTotal }
    ];

    // Create workbook
    const wb = XLSX.utils.book_new();

    // Add sheets
    const entriesSheet = XLSX.utils.json_to_sheet(entriesData);
    const expensesSheet = XLSX.utils.json_to_sheet(expensesData);
    const summarySheet = XLSX.utils.json_to_sheet(summaryData);

    XLSX.utils.book_append_sheet(wb, entriesSheet, 'Daily Entries');
    XLSX.utils.book_append_sheet(wb, expensesSheet, 'Expenses');
    XLSX.utils.book_append_sheet(wb, summarySheet, 'Summary');

    // Download file
    const fileName = `Taxi_${monthNames[month]}_${year}.xlsx`;
    XLSX.writeFile(wb, fileName);

    showToast('Excel downloaded! 📥');
}

// ===== Toast Notification =====
function showToast(message) {
    const toast = document.getElementById('toast');
    toast.querySelector('.toast-message').textContent = message;
    toast.classList.add('show');

    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}
