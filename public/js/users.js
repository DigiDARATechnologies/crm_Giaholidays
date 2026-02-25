let currentPage = 1;
let branches = [];
let currentUser = null;
async function initUsers() {
    currentUser = await CRM.checkAuth();
    if (!currentUser) return;
    if (currentUser.role !== 'admin') {
        window.location.href = '/dashboard.html';
        return;
    }
    document.getElementById('userName').textContent = currentUser.name;
    await loadBranches();
    await loadUsers();
}
async function loadBranches() {
    try {
        const response = await CRM.apiRequest('/branches');
        if (response.success) branches = response.data;
    } catch (error) {
        console.error('Load branches error:', error);
    }
}
async function loadUsers() {
    try {
        const params = new URLSearchParams({ page: currentPage, limit: 10 });
        const response = await CRM.apiRequest(`/users?${params}`);
        if (response.success) {
            displayUsers(response.data);
            displayPagination(response.pagination);
        }
    } catch (error) {
        console.error('Load users error:', error);
    }
}
function displayUsers(users) {
    const tbody = document.getElementById('usersTableBody');
    if (users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center">No users found</td></tr>';
        return;
    }
    tbody.innerHTML = users.map(u => `
        <tr>
            <td>${u.name}</td>
            <td>${u.email}</td>
            <td><span class="badge badge-${u.role === 'admin' ? 'danger' : 'primary'}">${u.role}</span></td>
            <td>${u.branch_name || '-'}</td>
            <td>${u.phone || '-'}</td>
            <td><span class="badge badge-${u.status === 'active' ? 'success' : 'warning'}">${u.status}</span></td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="editUser(${u.id})"><i class="fas fa-edit"></i></button>
                <button class="btn btn-sm btn-${u.status === 'active' ? 'warning' : 'success'}" onclick="toggleStatus(${u.id}, '${u.status}')">
                    <i class="fas fa-${u.status === 'active' ? 'ban' : 'check'}"></i>
                </button>
                <button class="btn btn-sm btn-danger" onclick="deleteUser(${u.id})"><i class="fas fa-trash"></i></button>
            </td>
        </tr>
    `).join('');
}
async function toggleStatus(id, currentStatus) {
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
    try {
        const response = await CRM.apiRequest(`/users/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status: newStatus }) });
        if (response.success) {
            CRM.showAlert(`User ${newStatus === 'active' ? 'activated' : 'deactivated'} successfully`, 'success');
            loadUsers();
        }
    } catch (error) {
        console.error('Toggle status error:', error);
    }
}
async function editUser(id) {
    try {
        const response = await CRM.apiRequest(`/users/${id}`);
        if (response.success) {
            const u = response.data;
            document.getElementById('modalTitle').textContent = 'Edit User';
            document.getElementById('userModalBody').innerHTML = `
                <form id="editUserForm">
                    <input type="hidden" id="editUserId" value="${u.id}">
                    <div class="form-group"><label>Name</label><input type="text" class="form-control" id="editName" value="${u.name}" required></div>
                    <div class="form-group"><label>Email</label><input type="email" class="form-control" id="editEmail" value="${u.email}" required></div>
                    <div class="form-group"><label>Role</label><select class="form-select" id="editRole"><option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin</option><option value="staff" ${u.role === 'staff' ? 'selected' : ''}>Staff</option></select></div>
                    <div class="form-group"><label>Branch</label><select class="form-select" id="editBranch"><option value="">No Branch</option>${branches.map(b => `<option value="${b.id}" ${u.branch_id == b.id ? 'selected' : ''}>${b.name}</option>`).join('')}</select></div>
                    <div class="form-group"><label>Phone</label><input type="text" class="form-control" id="editPhone" value="${u.phone || ''}"></div>
                    <div class="form-group"><label>Status</label><select class="form-select" id="editStatus"><option value="active" ${u.status === 'active' ? 'selected' : ''}>Active</option><option value="inactive" ${u.status === 'inactive' ? 'selected' : ''}>Inactive</option></select></div>
                    <div class="form-group"><label>New Password (leave blank to keep current)</label><input type="password" class="form-control" id="editPassword"></div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" onclick="closeModal('userModal')">Cancel</button>
                        <button type="button" class="btn btn-primary" onclick="saveUser()">Save</button>
                    </div>
                </form>
            `;
            document.getElementById('userModal').style.display = 'block';
        }
    } catch (error) {
        console.error('Edit user error:', error);
    }
}
async function saveUser() {
    try {
        const id = document.getElementById('editUserId').value;
        const data = {
            name: document.getElementById('editName').value,
            email: document.getElementById('editEmail').value,
            role: document.getElementById('editRole').value,
            branch_id: document.getElementById('editBranch').value || null,
            phone: document.getElementById('editPhone').value,
            status: document.getElementById('editStatus').value
        };
        const password = document.getElementById('editPassword').value;
        if (password) data.password = password;
        const response = await CRM.apiRequest(`/users/${id}`, { method: 'PUT', body: JSON.stringify(data) });
        if (response.success) {
            CRM.showAlert('User updated successfully', 'success');
            closeModal('userModal');
            loadUsers();
        }
    } catch (error) {
        console.error('Save user error:', error);
    }
}
async function deleteUser(id) {
    if (!confirm('Are you sure? This cannot be undone.')) return;
    try {
        const response = await CRM.apiRequest(`/users/${id}`, { method: 'DELETE' });
        if (response.success) {
            CRM.showAlert('User deleted', 'success');
            loadUsers();
        }
    } catch (error) {
        console.error('Delete user error:', error);
    }
}
function showAddUserModal() {
    document.getElementById('modalTitle').textContent = 'Add User';
    document.getElementById('userModalBody').innerHTML = `
        <form id="addUserForm">
            <div class="form-group"><label>Name</label><input type="text" class="form-control" id="addName" required></div>
            <div class="form-group"><label>Email</label><input type="email" class="form-control" id="addEmail" required></div>
            <div class="form-group"><label>Password</label><input type="password" class="form-control" id="addPassword" required></div>
            <div class="form-group"><label>Role</label><select class="form-select" id="addRole"><option value="staff">Staff</option><option value="admin">Admin</option></select></div>
            <div class="form-group"><label>Branch</label><select class="form-select" id="addBranch"><option value="">No Branch</option>${branches.map(b => `<option value="${b.id}">${b.name}</option>`).join('')}</select></div>
            <div class="form-group"><label>Phone</label><input type="text" class="form-control" id="addPhone"></div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" onclick="closeModal('userModal')">Cancel</button>
                <button type="button" class="btn btn-primary" onclick="addUser()">Add</button>
            </div>
        </form>
    `;
    document.getElementById('userModal').style.display = 'block';
}
async function addUser() {
    try {
        const data = {
            name: document.getElementById('addName').value,
            email: document.getElementById('addEmail').value,
            password: document.getElementById('addPassword').value,
            role: document.getElementById('addRole').value,
            branch_id: document.getElementById('addBranch').value || null,
            phone: document.getElementById('addPhone').value
        };
        const response = await CRM.apiRequest('/users', { method: 'POST', body: JSON.stringify(data) });
        if (response.success) {
            CRM.showAlert('User added successfully', 'success');
            closeModal('userModal');
            loadUsers();
        }
    } catch (error) {
        console.error('Add user error:', error);
    }
}
function displayPagination(pagination) {
    const container = document.getElementById('pagination');
    if (pagination.pages <= 1) { container.innerHTML = ''; return; }
    let html = '<ul class="pagination">';
    html += `<li><a href="#" onclick="changePage(${currentPage - 1}); return false;" ${currentPage === 1 ? 'style="pointer-events: none;"' : ''}>Previous</a></li>`;
    for (let i = 1; i <= pagination.pages; i++) {
        html += `<li><a href="#" onclick="changePage(${i}); return false;" class="${i === currentPage ? 'active' : ''}">${i}</a></li>`;
    }
    html += `<li><a href="#" onclick="changePage(${currentPage + 1}); return false;" ${currentPage === pagination.pages ? 'style="pointer-events: none;"' : ''}>Next</a></li>`;
    html += '</ul>';
    container.innerHTML = html;
}
function changePage(page) { currentPage = page; loadUsers(); }
function closeModal(id) { document.getElementById(id).style.display = 'none'; }
document.addEventListener('DOMContentLoaded', initUsers);
