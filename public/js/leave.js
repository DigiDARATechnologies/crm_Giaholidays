let currentUser = null;
async function initLeave() {
    currentUser = await CRM.checkAuth();
    if (!currentUser) return;
    document.getElementById('userName').textContent = currentUser.name;
    await loadLeaveRequests();
}
async function loadLeaveRequests() {
    try {
        const response = await CRM.apiRequest('/leave/my');
        if (response.success) {
            displayLeaveRequests(response.data);
        }
    } catch (error) {
        console.error('Load leave requests error:', error);
    }
}
function displayLeaveRequests(leaves) {
    const tbody = document.getElementById('leaveTableBody');
    if (leaves.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">No leave requests found</td></tr>';
        return;
    }
    tbody.innerHTML = leaves.map(l => `
        <tr>
            <td>${l.type}</td>
            <td>${CRM.formatDate(l.from_date)}</td>
            <td>${CRM.formatDate(l.to_date)}</td>
            <td>${l.reason}</td>
            <td><span class="badge badge-${getStatusClass(l.status)}">${l.status}</span></td>
            <td>
                ${l.status === 'Pending' ? `<button class="btn btn-sm btn-warning" onclick="editLeave(${l.id})"><i class="fas fa-edit"></i></button>` : ''}
                ${l.status === 'Pending' ? `<button class="btn btn-sm btn-danger" onclick="deleteLeave(${l.id})"><i class="fas fa-trash"></i></button>` : ''}
            </td>
        </tr>
    `).join('');
}
function getStatusClass(status) {
    const classes = { 'Pending': 'warning', 'Approved': 'success', 'Rejected': 'danger' };
    return classes[status] || 'secondary';
}
function showAddLeaveModal() {
    document.getElementById('modalTitle').textContent = 'Request Leave';
    document.getElementById('leaveModalBody').innerHTML = `
        <form id="addLeaveForm">
            <div class="form-group"><label>Type</label><select class="form-select" id="addType"><option>Leave</option><option>Permission</option></select></div>
            <div class="form-group"><label>From Date</label><input type="date" class="form-control" id="addFromDate" required></div>
            <div class="form-group"><label>To Date</label><input type="date" class="form-control" id="addToDate" required></div>
            <div class="form-group"><label>Reason</label><textarea class="form-control" id="addReason" required></textarea></div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" onclick="closeModal('leaveModal')">Cancel</button>
                <button type="button" class="btn btn-primary" onclick="addLeave()">Submit</button>
            </div>
        </form>
    `;
    document.getElementById('leaveModal').style.display = 'block';
}
async function addLeave() {
    try {
        const data = {
            type: document.getElementById('addType').value,
            from_date: document.getElementById('addFromDate').value,
            to_date: document.getElementById('addToDate').value,
            reason: document.getElementById('addReason').value
        };
        const response = await CRM.apiRequest('/leave', { method: 'POST', body: JSON.stringify(data) });
        if (response.success) {
            CRM.showAlert('Leave request submitted successfully', 'success');
            closeModal('leaveModal');
            loadLeaveRequests();
        }
    } catch (error) {
        console.error('Add leave error:', error);
    }
}
async function editLeave(id) {
    try {
        const response = await CRM.apiRequest(`/leave/${id}`);
        if (response.success) {
            const l = response.data;
            document.getElementById('modalTitle').textContent = 'Edit Leave Request';
            document.getElementById('leaveModalBody').innerHTML = `
                <form id="editLeaveForm">
                    <input type="hidden" id="editLeaveId" value="${l.id}">
                    <div class="form-group"><label>Type</label><select class="form-select" id="editType"><option value="Leave" ${l.type === 'Leave' ? 'selected' : ''}>Leave</option><option value="Permission" ${l.type === 'Permission' ? 'selected' : ''}>Permission</option></select></div>
                    <div class="form-group"><label>From Date</label><input type="date" class="form-control" id="editFromDate" value="${l.from_date}" required></div>
                    <div class="form-group"><label>To Date</label><input type="date" class="form-control" id="editToDate" value="${l.to_date}" required></div>
                    <div class="form-group"><label>Reason</label><textarea class="form-control" id="editReason" required>${l.reason}</textarea></div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" onclick="closeModal('leaveModal')">Cancel</button>
                        <button type="button" class="btn btn-primary" onclick="saveLeave()">Save</button>
                    </div>
                </form>
            `;
            document.getElementById('leaveModal').style.display = 'block';
        }
    } catch (error) {
        console.error('Edit leave error:', error);
    }
}
async function saveLeave() {
    try {
        const id = document.getElementById('editLeaveId').value;
        const data = {
            type: document.getElementById('editType').value,
            from_date: document.getElementById('editFromDate').value,
            to_date: document.getElementById('editToDate').value,
            reason: document.getElementById('editReason').value
        };
        const response = await CRM.apiRequest(`/leave/${id}`, { method: 'PUT', body: JSON.stringify(data) });
        if (response.success) {
            CRM.showAlert('Leave request updated successfully', 'success');
            closeModal('leaveModal');
            loadLeaveRequests();
        }
    } catch (error) {
        console.error('Save leave error:', error);
    }
}
async function deleteLeave(id) {
    if (!confirm('Are you sure?')) return;
    try {
        const response = await CRM.apiRequest(`/leave/${id}`, { method: 'DELETE' });
        if (response.success) {
            CRM.showAlert('Leave request deleted', 'success');
            loadLeaveRequests();
        }
    } catch (error) {
        console.error('Delete leave error:', error);
    }
}
function closeModal(id) { document.getElementById(id).style.display = 'none'; }
document.addEventListener('DOMContentLoaded', initLeave);
