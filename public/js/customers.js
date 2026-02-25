let currentPage = 1;
async function initCustomers() {
    const user = await CRM.checkAuth();
    if (!user) return;
    document.getElementById('userName').textContent = user.name;
    await loadCustomers();
    document.getElementById('searchInput').addEventListener('input', CRM.debounce(() => { currentPage = 1; loadCustomers(); }, 500));
}
async function loadCustomers() {
    try {
        const search = document.getElementById('searchInput').value;
        const params = new URLSearchParams({ page: currentPage, limit: 10 });
        if (search) params.append('search', search);
        const response = await CRM.apiRequest(`/customers?${params}`);
        if (response.success) {
            displayCustomers(response.data);
            displayPagination(response.pagination);
        }
    } catch (error) {
        console.error('Load customers error:', error);
    }
}
function displayCustomers(customers) {
    const tbody = document.getElementById('customersTableBody');
    if (customers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center">No customers found</td></tr>';
        return;
    }
    tbody.innerHTML = customers.map(c => `
        <tr>
            <td>${c.name}</td><td>${c.contact}</td><td>${c.email || '-'}</td><td>${c.city || '-'}</td>
            <td><span class="badge badge-info">${c.query_count || 0}</span></td>
            <td><span class="badge badge-info">${c.enquiry_count || 0}</span></td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="viewCustomer(${c.id})"><i class="fas fa-eye"></i></button>
                <button class="btn btn-sm btn-warning" onclick="editCustomer(${c.id})"><i class="fas fa-edit"></i></button>
                <button class="btn btn-sm btn-danger" onclick="deleteCustomer(${c.id})"><i class="fas fa-trash"></i></button>
            </td>
        </tr>
    `).join('');
}
async function viewCustomer(id) {
    try {
        const response = await CRM.apiRequest(`/customers/${id}`);
        if (response.success) {
            const c = response.data;
            document.getElementById('modalTitle').textContent = `Customer: ${c.name}`;
            document.getElementById('customerModalBody').innerHTML = `
                <div class="row">
                    <div class="col-md-6"><strong>Name:</strong> ${c.name}</div>
                    <div class="col-md-6"><strong>Contact:</strong> ${c.contact}</div>
                    <div class="col-md-6"><strong>Email:</strong> ${c.email || '-'}</div>
                    <div class="col-md-6"><strong>Address:</strong> ${c.address || '-'}</div>
                    <div class="col-md-12 mt-3"><h5>Queries (${c.queries.length})</h5>
                        ${c.queries.map(q => `<div class="card mb-2"><div class="card-body"><strong>${q.stage}</strong> - ${q.priority} - ${q.nature}</div></div>`).join('')}
                    </div>
                    <div class="col-md-12 mt-3"><h5>Enquiries (${c.enquiries.length})</h5>
                        ${c.enquiries.map(e => `<div class="card mb-2"><div class="card-body"><strong>${e.type}</strong> - ${e.status}</div></div>`).join('')}
                    </div>
                </div>
            `;
            document.getElementById('customerModal').style.display = 'block';
        }
    } catch (error) {
        console.error('View customer error:', error);
    }
}
async function editCustomer(id) {
    try {
        const response = await CRM.apiRequest(`/customers/${id}`);
        if (response.success) {
            const c = response.data;
            document.getElementById('modalTitle').textContent = 'Edit Customer';
            document.getElementById('customerModalBody').innerHTML = `
                <form id="editCustomerForm">
                    <input type="hidden" id="editCustomerId" value="${c.id}">
                    <div class="form-group"><label>Name</label><input type="text" class="form-control" id="editName" value="${c.name}" required></div>
                    <div class="form-group"><label>Contact</label><input type="text" class="form-control" id="editContact" value="${c.contact}" required></div>
                    <div class="form-group"><label>Email</label><input type="email" class="form-control" id="editEmail" value="${c.email || ''}"></div>
                    <div class="form-group"><label>Address</label><textarea class="form-control" id="editAddress">${c.address || ''}</textarea></div>
                    <div class="form-group"><label>City</label><input type="text" class="form-control" id="editCity" value="${c.city || ''}"></div>
                    <div class="form-group"><label>State</label><input type="text" class="form-control" id="editState" value="${c.state || ''}"></div>
                    <div class="form-group"><label>Pincode</label><input type="text" class="form-control" id="editPincode" value="${c.pincode || ''}"></div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" onclick="closeModal('customerModal')">Cancel</button>
                        <button type="button" class="btn btn-primary" onclick="saveCustomer()">Save</button>
                    </div>
                </form>
            `;
            document.getElementById('customerModal').style.display = 'block';
        }
    } catch (error) {
        console.error('Edit customer error:', error);
    }
}
async function saveCustomer() {
    try {
        const id = document.getElementById('editCustomerId').value;
        const data = {
            name: document.getElementById('editName').value,
            contact: document.getElementById('editContact').value,
            email: document.getElementById('editEmail').value,
            address: document.getElementById('editAddress').value,
            city: document.getElementById('editCity').value,
            state: document.getElementById('editState').value,
            pincode: document.getElementById('editPincode').value
        };
        const response = await CRM.apiRequest(`/customers/${id}`, { method: 'PUT', body: JSON.stringify(data) });
        if (response.success) {
            CRM.showAlert('Customer updated successfully', 'success');
            closeModal('customerModal');
            loadCustomers();
        }
    } catch (error) {
        console.error('Save customer error:', error);
    }
}
async function deleteCustomer(id) {
    if (!confirm('Are you sure?')) return;
    try {
        const response = await CRM.apiRequest(`/customers/${id}`, { method: 'DELETE' });
        if (response.success) {
            CRM.showAlert('Customer deleted', 'success');
            loadCustomers();
        }
    } catch (error) {
        console.error('Delete customer error:', error);
    }
}
function showAddCustomerModal() {
    document.getElementById('modalTitle').textContent = 'Add Customer';
    document.getElementById('customerModalBody').innerHTML = `
        <form id="addCustomerForm">
            <div class="form-group"><label>Name</label><input type="text" class="form-control" id="addName" required></div>
            <div class="form-group"><label>Contact</label><input type="text" class="form-control" id="addContact" required></div>
            <div class="form-group"><label>Email</label><input type="email" class="form-control" id="addEmail"></div>
            <div class="form-group"><label>Address</label><textarea class="form-control" id="addAddress"></textarea></div>
            <div class="form-group"><label>City</label><input type="text" class="form-control" id="addCity"></div>
            <div class="form-group"><label>State</label><input type="text" class="form-control" id="addState"></div>
            <div class="form-group"><label>Pincode</label><input type="text" class="form-control" id="addPincode"></div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" onclick="closeModal('customerModal')">Cancel</button>
                <button type="button" class="btn btn-primary" onclick="addCustomer()">Add</button>
            </div>
        </form>
    `;
    document.getElementById('customerModal').style.display = 'block';
}
async function addCustomer() {
    try {
        const data = {
            name: document.getElementById('addName').value,
            contact: document.getElementById('addContact').value,
            email: document.getElementById('addEmail').value,
            address: document.getElementById('addAddress').value,
            city: document.getElementById('addCity').value,
            state: document.getElementById('addState').value,
            pincode: document.getElementById('addPincode').value
        };
        const response = await CRM.apiRequest('/customers', { method: 'POST', body: JSON.stringify(data) });
        if (response.success) {
            CRM.showAlert('Customer added successfully', 'success');
            closeModal('customerModal');
            loadCustomers();
        }
    } catch (error) {
        console.error('Add customer error:', error);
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
function changePage(page) { currentPage = page; loadCustomers(); }
function closeModal(id) { document.getElementById(id).style.display = 'none'; }
document.addEventListener('DOMContentLoaded', initCustomers);
