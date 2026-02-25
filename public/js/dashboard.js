/**
 * Dashboard JavaScript
 */

let historyChart, branchChart, forecastChart;
let currentUser = null;

// Initialize dashboard
async function initDashboard() {
    // Check authentication
    currentUser = await CRM.checkAuth();
    if (!currentUser) return;

    // Set user name
    document.getElementById('userName').textContent = currentUser.name;

    // Load dashboard data
    await loadDashboardData();
}

// Load dashboard statistics
async function loadDashboardData() {
    try {
        const response = await CRM.apiRequest('/dashboard/stats');
        
        if (response.success) {
            const data = response.data;
            
            // Update stats cards
            document.getElementById('totalLeads').textContent = data.totalLeads;
            document.getElementById('totalQueries').textContent = data.totalQueries;
            document.getElementById('pendingFollowups').textContent = data.pendingFollowups;
            document.getElementById('totalBranches').textContent = data.totalBranches;
            document.getElementById('totalCustomers').textContent = data.totalCustomers;
            document.getElementById('newCustomers').textContent = data.newCustomers;
            document.getElementById('activeCustomers').textContent = data.activeCustomers;
            
            // Peak month
            if (data.peakLowMonths && data.peakLowMonths.length > 0) {
                const peakMonth = data.peakLowMonths[0];
                document.getElementById('peakMonth').textContent = `${peakMonth.month}: ${peakMonth.count}`;
            }
            
            // Initialize charts
            initHistoryChart(data.historyChart);
            initBranchChart(data.branchDemand);
            initForecastChart(data.seasonalForecast);
        } else {
            CRM.showAlert('Failed to load dashboard data', 'danger');
        }
    } catch (error) {
        console.error('Dashboard load error:', error);
        CRM.showAlert('Error loading dashboard', 'danger');
    }
}

// Initialize 6-month history chart
function initHistoryChart(data) {
    const ctx = document.getElementById('historyChart').getContext('2d');
    
    if (historyChart) {
        historyChart.destroy();
    }
    
    historyChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: data.map(item => item.month),
            datasets: [{
                label: 'Queries',
                data: data.map(item => item.count),
                borderColor: '#4e73df',
                backgroundColor: 'rgba(78, 115, 223, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

// Initialize branch-wise demand chart
function initBranchChart(data) {
    const ctx = document.getElementById('branchChart').getContext('2d');
    
    if (branchChart) {
        branchChart.destroy();
    }
    
    branchChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: data.map(item => item.branch_name),
            datasets: [{
                data: data.map(item => item.query_count),
                backgroundColor: [
                    '#4e73df',
                    '#1cc88a',
                    '#36b9cc',
                    '#f6c23e',
                    '#e74a3b'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}

// Initialize forecast chart
function initForecastChart(data) {
    const ctx = document.getElementById('forecastChart').getContext('2d');
    
    if (forecastChart) {
        forecastChart.destroy();
    }
    
    forecastChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: data.map(item => item.month),
            datasets: [{
                label: 'Forecast',
                data: data.map(item => item.forecast || 0),
                backgroundColor: '#36b9cc',
                borderColor: '#2c9faf',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', initDashboard);
