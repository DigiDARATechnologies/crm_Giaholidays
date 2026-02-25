/**
 * Branches (Office Management) Module JavaScript
 */

let currentUser = null;

async function initBranches() {
    currentUser = await CRM.checkAuth();
    if (!currentUser) return;
    
    document.getElementById('userName').textContent = currentUser.name;
    
    // Show admin section only for admins
    if (currentUser.role === 'admin') {
        document.getElementById('adminSection').style.display = 'block';
    }
    
    await loadBranches();
}

async function loadBranches() {
    try {
        const response = await CRM.apiRequest('/branches');
        if (response.success) {
            displayBranches(response.data);
        }
    } catch (error) {
        console.error('Load branches error:', error);
    }
}

function displayBranches(branches) {
    const container = document.getElementById('branchesContainer');
    
    if (branches.length === 0) {
        container.innerHTML = '<div class="col-md-12"><div class="alert alert-info">No branches found</div></div>';
        return;
    }
    
    container.innerHTML = branches.map(branch => `
        <div class="col-md-6 mb-3">
            <div class="card">
                <div class="card-header">
                    <h5>${branch.name}</h5>
                </div>
                <div class="card-body">
                    <p><strong>Address:</strong> ${branch.address}</p>
                    ${branch.city ? `<p><strong>City:</strong> ${branch.city}</p>` : ''}
                    ${branch.state ? `<p><strong>State:</strong> ${branch.state}</p>` : ''}
                    ${branch.pincode ? `<p><strong>Pincode:</strong> ${branch.pincode}</p>` : ''}
                    <p><strong>Phone:</strong> ${branch.phone}</p>
                    ${branch.email ? `<p><strong>Email:</strong> ${branch.email}</p>` : ''}
                    <p><strong>Staff Count:</strong> ${branch.staff_count || 0}</p>
                    <p><strong>Queries Count:</strong> ${branch.queries_count || 0}</p>
                    ${currentUser.role === 'admin' ? `
                        <div class="mt-2">
                            <button class="btn btn-sm btn-warning" onclick="editBranch(${branch.id})">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                            <button class="btn btn-sm btn-danger" onclick="deleteBranch(${branch.id})">
                                <i class="fas fa-trash"></i> Delete
                            </button>
                        </div>
                    ` : ''}
                </div>
            </div>
        </div>
    `).join('');
}

async function editBranch(id) {
    try {
        const response = await CRM.apiRequest(`/branches/${id}`);
        if (response.success) {
            const branch = response.data;
            document.getElementById('modalTitle').textContent = 'Edit Branch';
            document.getElementById('branchModalBody').innerHTML = `
                <form id="editBranchForm">
                    <input type="hidden" id="editBranchId" value="${branch.id}">
                    <div class="form-group"><label>Name</label><input type="text" class="form-control" id="editName" value="${branch.name}" required></div>
                    <div class="form-group"><label>Address</label><textarea class="form-control" id="editAddress" required>${branch.address}</textarea></div>
                    <div class="form-group"><label>City</label><input type="text" class="form-control" id="editCity" value="${branch.city || ''}"></div>
                    <div class="form-group"><label>State</label><input type="text" class="form-control" id="editState" value="${branch.state || ''}"></div>
                    <div class="form-group"><label>Pincode</label><input type="text" class="form-control" id="editPincode" value="${branch.pincode || ''}"></div>
                    <div class="form-group"><label>Phone</label><input type="text" class="form-control" id="editPhone" value="${branch.phone}" required></div>
                    <div class="form-group"><label>Email</label><input type="email" class="form-control" id="editEmail" value="${branch.email || ''}"></div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" onclick="closeModal('branchModal')">Cancel</button>
                        <button type="button" class="btn btn-primary" onclick="saveBranch()">Save</button>
                    </div>
                </form>
            `;
            document.getElementById('branchModal').style.display = 'block';
        }
    } catch (error) {
        console.error('Edit branch error:', error);
    }
}

async function saveBranch() {
    try {
        const id = document.getElementById('editBranchId').value;
        const data = {
            name: document.getElementById('editName').value,
            address: document.getElementById('editAddress').value,
            city: document.getElementById('editCity').value,
            state: document.getElementById('editState').value,
            pincode: document.getElementById('editPincode').value,
            phone: document.getElementById('editPhone').value,
            email: document.getElementById('editEmail').value
        };
        
        const response = await CRM.apiRequest(`/branches/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
        
        if (response.success) {
            CRM.showAlert('Branch updated successfully', 'success');
            closeModal('branchModal');
            loadBranches();
        }
    } catch (error) {
        console.error('Save branch error:', error);
    }
}

async function deleteBranch(id) {
    if (!confirm('Are you sure you want to delete this branch?')) return;
    
    try {
        const response = await CRM.apiRequest(`/branches/${id}`, {
            method: 'DELETE'
        });
        
        if (response.success) {
            CRM.showAlert('Branch deleted successfully', 'success');
            loadBranches();
        }
    } catch (error) {
        console.error('Delete branch error:', error);
    }
}

function showAddBranchModal() {
    document.getElementById('modalTitle').textContent = 'Add Branch';
    document.getElementById('branchModalBody').innerHTML = `
        <form id="addBranchForm">
            <div class="form-group"><label>Name</label><input type="text" class="form-control" id="addName" required></div>
            <div class="form-group"><label>Address</label><textarea class="form-control" id="addAddress" required></textarea></div>
            <div class="form-group"><label>City</label><input type="text" class="form-control" id="addCity"></div>
            <div class="form-group"><label>State</label><input type="text" class="form-control" id="addState"></div>
            <div class="form-group"><label>Pincode</label><input type="text" class="form-control" id="addPincode"></div>
            <div class="form-group"><label>Phone</label><input type="text" class="form-control" id="addPhone" required></div>
            <div class="form-group"><label>Email</label><input type="email" class="form-control" id="addEmail"></div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" onclick="closeModal('branchModal')">Cancel</button>
                <button type="button" class="btn btn-primary" onclick="addBranch()">Add</button>
            </div>
        </form>
    `;
    document.getElementById('branchModal').style.display = 'block';
}

async function addBranch() {
    try {
        const data = {
            name: document.getElementById('addName').value,
            address: document.getElementById('addAddress').value,
            city: document.getElementById('addCity').value,
            state: document.getElementById('addState').value,
            pincode: document.getElementById('addPincode').value,
            phone: document.getElementById('addPhone').value,
            email: document.getElementById('addEmail').value
        };
        
        const response = await CRM.apiRequest('/branches', {
            method: 'POST',
            body: JSON.stringify(data)
        });
        
        if (response.success) {
            CRM.showAlert('Branch created successfully', 'success');
            closeModal('branchModal');
            loadBranches();
        }
    } catch (error) {
        console.error('Add branch error:', error);
    }
}

function closeModal(id) {
    document.getElementById(id).style.display = 'none';
}

document.addEventListener('DOMContentLoaded', initBranches);
