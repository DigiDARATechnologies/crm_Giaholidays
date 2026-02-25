/**
 * Shifts Module JavaScript
 */

let currentUser = null;
let branches = [];

async function initShifts() {
    currentUser = await CRM.checkAuth();
    if (!currentUser) return;
    
    document.getElementById('userName').textContent = currentUser.name;
    
    // Show admin section only for admins
    if (currentUser.role === 'admin') {
        document.getElementById('adminSection').style.display = 'block';
    }
    
    await loadBranches();
    await loadShifts();
}

async function loadBranches() {
    try {
        const response = await CRM.apiRequest('/branches');
        if (response.success) {
            branches = response.data;
        }
    } catch (error) {
        console.error('Load branches error:', error);
    }
}

async function loadShifts() {
    try {
        const response = await CRM.apiRequest('/shifts');
        if (response.success) {
            displayShifts(response.data);
        }
    } catch (error) {
        console.error('Load shifts error:', error);
    }
}

function displayShifts(shifts) {
    const container = document.getElementById('shiftsContainer');
    
    if (shifts.length === 0) {
        container.innerHTML = '<div class="col-md-12"><div class="alert alert-info">No shifts found</div></div>';
        return;
    }
    
    container.innerHTML = shifts.map(shift => `
        <div class="col-md-6 mb-3">
            <div class="card">
                <div class="card-header">
                    <h5>${shift.name} - ${shift.branch_name}</h5>
                </div>
                <div class="card-body">
                    <p><strong>Timing:</strong> ${shift.start_time} - ${shift.end_time}</p>
                    <p><strong>Assigned Staff:</strong> ${shift.assigned_staff_count || 0}</p>
                    ${shift.description ? `<p><strong>Description:</strong> ${shift.description}</p>` : ''}
                    ${currentUser.role === 'admin' ? `
                        <div class="mt-2">
                            <button class="btn btn-sm btn-primary" onclick="viewShift(${shift.id})">
                                <i class="fas fa-eye"></i> View
                            </button>
                            <button class="btn btn-sm btn-warning" onclick="editShift(${shift.id})">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                            <button class="btn btn-sm btn-danger" onclick="deleteShift(${shift.id})">
                                <i class="fas fa-trash"></i> Delete
                            </button>
                        </div>
                    ` : ''}
                </div>
            </div>
        </div>
    `).join('');
}

async function viewShift(id) {
    try {
        const response = await CRM.apiRequest(`/shifts/${id}`);
        if (response.success) {
            const shift = response.data;
            document.getElementById('modalTitle').textContent = `Shift: ${shift.name}`;
            document.getElementById('shiftModalBody').innerHTML = `
                <div class="row">
                    <div class="col-md-6"><strong>Branch:</strong> ${shift.branch_name}</div>
                    <div class="col-md-6"><strong>Name:</strong> ${shift.name}</div>
                    <div class="col-md-6"><strong>Start Time:</strong> ${shift.start_time}</div>
                    <div class="col-md-6"><strong>End Time:</strong> ${shift.end_time}</div>
                    ${shift.description ? `<div class="col-md-12"><strong>Description:</strong> ${shift.description}</div>` : ''}
                    <div class="col-md-12 mt-3">
                        <h5>Assigned Staff (${shift.assigned_staff.length})</h5>
                        ${shift.assigned_staff.length > 0 ? 
                            shift.assigned_staff.map(s => `<div class="card mb-2"><div class="card-body">${s.name} - ${s.email}</div></div>`).join('') :
                            '<p>No staff assigned</p>'
                        }
                    </div>
                </div>
            `;
            document.getElementById('shiftModal').style.display = 'block';
        }
    } catch (error) {
        console.error('View shift error:', error);
    }
}

async function editShift(id) {
    try {
        const response = await CRM.apiRequest(`/shifts/${id}`);
        if (response.success) {
            const shift = response.data;
            document.getElementById('modalTitle').textContent = 'Edit Shift';
            document.getElementById('shiftModalBody').innerHTML = `
                <form id="editShiftForm">
                    <input type="hidden" id="editShiftId" value="${shift.id}">
                    <div class="form-group">
                        <label>Branch</label>
                        <select class="form-select" id="editBranchId" required>
                            ${branches.map(b => `<option value="${b.id}" ${b.id == shift.branch_id ? 'selected' : ''}>${b.name}</option>`).join('')}
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Name</label>
                        <input type="text" class="form-control" id="editName" value="${shift.name}" required>
                    </div>
                    <div class="form-group">
                        <label>Start Time</label>
                        <input type="time" class="form-control" id="editStartTime" value="${shift.start_time}" required>
                    </div>
                    <div class="form-group">
                        <label>End Time</label>
                        <input type="time" class="form-control" id="editEndTime" value="${shift.end_time}" required>
                    </div>
                    <div class="form-group">
                        <label>Description</label>
                        <textarea class="form-control" id="editDescription">${shift.description || ''}</textarea>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" onclick="closeModal('shiftModal')">Cancel</button>
                        <button type="button" class="btn btn-primary" onclick="saveShift()">Save</button>
                    </div>
                </form>
            `;
            document.getElementById('shiftModal').style.display = 'block';
        }
    } catch (error) {
        console.error('Edit shift error:', error);
    }
}

async function saveShift() {
    try {
        const id = document.getElementById('editShiftId').value;
        const data = {
            branch_id: document.getElementById('editBranchId').value,
            name: document.getElementById('editName').value,
            start_time: document.getElementById('editStartTime').value,
            end_time: document.getElementById('editEndTime').value,
            description: document.getElementById('editDescription').value
        };
        
        const response = await CRM.apiRequest(`/shifts/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
        
        if (response.success) {
            CRM.showAlert('Shift updated successfully', 'success');
            closeModal('shiftModal');
            loadShifts();
        }
    } catch (error) {
        console.error('Save shift error:', error);
    }
}

async function deleteShift(id) {
    if (!confirm('Are you sure you want to delete this shift?')) return;
    
    try {
        const response = await CRM.apiRequest(`/shifts/${id}`, {
            method: 'DELETE'
        });
        
        if (response.success) {
            CRM.showAlert('Shift deleted successfully', 'success');
            loadShifts();
        }
    } catch (error) {
        console.error('Delete shift error:', error);
    }
}

function showAddShiftModal() {
    document.getElementById('modalTitle').textContent = 'Add Shift';
    document.getElementById('shiftModalBody').innerHTML = `
        <form id="addShiftForm">
            <div class="form-group">
                <label>Branch</label>
                <select class="form-select" id="addBranchId" required>
                    <option value="">Select Branch</option>
                    ${branches.map(b => `<option value="${b.id}">${b.name}</option>`).join('')}
                </select>
            </div>
            <div class="form-group">
                <label>Name</label>
                <input type="text" class="form-control" id="addName" required>
            </div>
            <div class="form-group">
                <label>Start Time</label>
                <input type="time" class="form-control" id="addStartTime" required>
            </div>
            <div class="form-group">
                <label>End Time</label>
                <input type="time" class="form-control" id="addEndTime" required>
            </div>
            <div class="form-group">
                <label>Description</label>
                <textarea class="form-control" id="addDescription"></textarea>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" onclick="closeModal('shiftModal')">Cancel</button>
                <button type="button" class="btn btn-primary" onclick="addShift()">Add</button>
            </div>
        </form>
    `;
    document.getElementById('shiftModal').style.display = 'block';
}

async function addShift() {
    try {
        const data = {
            branch_id: document.getElementById('addBranchId').value,
            name: document.getElementById('addName').value,
            start_time: document.getElementById('addStartTime').value,
            end_time: document.getElementById('addEndTime').value,
            description: document.getElementById('addDescription').value
        };
        
        const response = await CRM.apiRequest('/shifts', {
            method: 'POST',
            body: JSON.stringify(data)
        });
        
        if (response.success) {
            CRM.showAlert('Shift created successfully', 'success');
            closeModal('shiftModal');
            loadShifts();
        }
    } catch (error) {
        console.error('Add shift error:', error);
    }
}

function closeModal(id) {
    document.getElementById(id).style.display = 'none';
}

document.addEventListener('DOMContentLoaded', initShifts);
