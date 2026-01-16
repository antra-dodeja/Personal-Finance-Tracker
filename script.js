const list = document.getElementById('list');
const form = document.getElementById('transaction-form');
const text = document.getElementById('text');
const amount = document.getElementById('amount');
const category = document.getElementById('category');
const modalOverlay = document.getElementById('modal-overlay');
const modalTitle = document.getElementById('modal-title');
const exportBtn = document.getElementById('export-btn');

document.getElementById('current-date').innerText = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
let currentTransactionType = 'income';

// Modal Controls
function openModal(type) {
    currentTransactionType = type;
    modalTitle.innerText = type === 'income' ? 'Add Income' : 'Add Expense';
    modalOverlay.classList.add('active');
}

function closeModal() {
    modalOverlay.classList.remove('active');
    form.reset();
}

// core functionality: Delete
function removeTransaction(id) {
    // Filter out the transaction with the matching ID
    transactions = transactions.filter(t => t.id !== id);
    updateLocalStorage();
    init(); // This re-renders everything including charts
}

// core functionality: Update UI & Charts
function updateValues() {
    const amounts = transactions.map(t => t.amount);
    const total = amounts.reduce((acc, item) => (acc += item), 0).toFixed(2);
    const income = amounts.filter(item => item > 0).reduce((acc, item) => (acc += item), 0).toFixed(2);
    const expense = (amounts.filter(item => item < 0).reduce((acc, item) => (acc += item), 0) * -1).toFixed(2);

    document.getElementById('balance').innerText = `$${parseFloat(total).toLocaleString()}`;
    document.getElementById('money-plus').innerText = `+$${parseFloat(income).toLocaleString()}`;
    document.getElementById('money-minus').innerText = `-$${parseFloat(expense).toLocaleString()}`;

    updateDoughnutChart();
    updateTrendChart();
}

// Add Transaction DOM
function addTransactionDOM(t) {
    const sign = t.amount < 0 ? '-' : '+';
    const item = document.createElement('li');
    item.classList.add(t.amount < 0 ? 'minus' : 'plus');
    
    item.innerHTML = `
        <div>
            <strong>${t.text}</strong><br>
            <small style="color: #94a3b8">${t.category} • ${t.date}</small>
        </div>
        <div class="amount-box">
            <span style="font-weight: bold">${sign}$${Math.abs(t.amount).toLocaleString()}</span>
            <button class="delete-btn" onclick="removeTransaction(${t.id})">
                <i class="fas fa-trash-alt"></i>
            </button>
        </div>
    `;
    list.prepend(item);
}

// (Existing Form Submission Logic)
form.addEventListener('submit', (e) => {
    e.preventDefault();
    let val = Math.abs(parseFloat(amount.value));
    if (currentTransactionType === 'expense') val = -val;

    const transaction = {
        id: Math.floor(Math.random() * 10000000),
        text: text.value,
        amount: val,
        category: category.value,
        date: new Date().toLocaleDateString()
    };

    transactions.push(transaction);
    addTransactionDOM(transaction);
    updateValues();
    updateLocalStorage();
    closeModal();
});

// (Existing Chart Logic with Hollow/Tooltip Fix)
let doughnutChart;
function updateDoughnutChart() {
    const ctx = document.getElementById('expenseChart').getContext('2d');
    const expenses = transactions.filter(t => t.amount < 0);
    const cats = [...new Set(expenses.map(t => t.category))];
    const data = cats.map(c => expenses.filter(t => t.category === c).reduce((s, t) => s + Math.abs(t.amount), 0));
    const totalExp = data.reduce((a, b) => a + b, 0);

    if (doughnutChart) doughnutChart.destroy();
    doughnutChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: cats,
            datasets: [{
                data: data,
                backgroundColor: ['#38bdf8', '#818cf8', '#fb7185', '#fbbf24', '#34d399'],
                borderWidth: 0,
                cutout: '75%'
            }]
        },
        options: {
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom', labels: { color: '#94a3b8' } },
                tooltip: {
                    callbacks: {
                        label: (ctx) => {
                            const val = ctx.raw;
                            const perc = totalExp > 0 ? ((val / totalExp) * 100).toFixed(1) : 0;
                            return [` Amount: $${val.toLocaleString()}`, ` Share: ${perc}%`];
                        }
                    }
                }
            }
        }
    });
}

let trendChart;
function updateTrendChart() {
    const ctx = document.getElementById('trendChart').getContext('2d');
    let balanceArr = [];
    let current = 0;
    transactions.forEach(t => { current += t.amount; balanceArr.push(current); });

    if (trendChart) trendChart.destroy();
    trendChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: transactions.map(t => t.date),
            datasets: [{
                label: 'Balance History',
                data: balanceArr,
                borderColor: '#38bdf8',
                backgroundColor: 'rgba(56, 189, 248, 0.1)',
                fill: true,
                tension: 0.4
            }]
        },
        options: { scales: { y: { ticks: { color: '#94a3b8' } }, x: { display: false } } }
    });
}

function updateLocalStorage() { localStorage.setItem('transactions', JSON.stringify(transactions)); }

exportBtn.addEventListener('click', () => {
    let csv = "Date,Description,Category,Amount\n";
    transactions.forEach(t => csv += `${t.date},${t.text},${t.category},${t.amount}\n`);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fintrack_report.csv';
    a.click();
});

function init() {
    list.innerHTML = '';
    transactions.forEach(addTransactionDOM);
    updateValues();
}

init();