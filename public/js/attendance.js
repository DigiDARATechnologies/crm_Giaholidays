let currentUser = null;
async function initAttendance() {
    currentUser = await CRM.checkAuth();
    if (!currentUser) return;
    document.getElementById('userName').textContent = currentUser.name;
    checkTodayStatus();
    await loadAttendance();
}
async function checkTodayStatus() {
    try {
        const today = new Date().toISOString().split('T')[0];
        const response = await CRM.apiRequest(`/attendance/my?month=${new Date().getMonth() + 1}&year=${new Date().getFullYear()}`);
        if (response.success) {
            const todayRecord = response.data.find(a => a.date === today && !a.check_out_time);
            if (todayRecord) {
                document.getElementById('checkInBtn').style.display = 'none';
                document.getElementById('checkOutBtn').style.display = 'inline-block';
            }
        }
    } catch (error) {
        console.error('Check status error:', error);
    }
}
async function checkIn() {
    try {
        const response = await CRM.apiRequest('/attendance/checkin', { method: 'POST' });
        if (response.success) {
            CRM.showAlert('Checked in successfully', 'success');
            document.getElementById('checkInBtn').style.display = 'none';
            document.getElementById('checkOutBtn').style.display = 'inline-block';
            loadAttendance();
        }
    } catch (error) {
        console.error('Check-in error:', error);
    }
}
async function checkOut() {
    try {
        const response = await CRM.apiRequest('/attendance/checkout', { method: 'POST' });
        if (response.success) {
            CRM.showAlert(`Checked out successfully. Working hours: ${response.workingHours}`, 'success');
            document.getElementById('checkInBtn').style.display = 'inline-block';
            document.getElementById('checkOutBtn').style.display = 'none';
            loadAttendance();
        }
    } catch (error) {
        console.error('Check-out error:', error);
    }
}
async function loadAttendance() {
    try {
        const month = document.getElementById('monthFilter').value;
        const year = document.getElementById('yearFilter').value;
        const params = new URLSearchParams();
        if (month) params.append('month', month);
        if (year) params.append('year', year);
        const response = await CRM.apiRequest(`/attendance/my?${params}`);
        if (response.success) {
            displayAttendance(response.data);
        }
    } catch (error) {
        console.error('Load attendance error:', error);
    }
}
function displayAttendance(attendance) {
    const tbody = document.getElementById('attendanceTableBody');
    if (attendance.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center">No attendance records found</td></tr>';
        return;
    }
    tbody.innerHTML = attendance.map(a => `
        <tr>
            <td>${CRM.formatDate(a.date)}</td>
            <td>${a.check_in_time || '-'}</td>
            <td>${a.check_out_time || '-'}</td>
            <td>${a.working_hours ? a.working_hours.toFixed(2) + ' hrs' : '-'}</td>
            <td><span class="badge badge-${a.status === 'Present' ? 'success' : 'warning'}">${a.status}</span></td>
        </tr>
    `).join('');
}
document.addEventListener('DOMContentLoaded', initAttendance);
