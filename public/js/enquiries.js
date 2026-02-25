let currentPage = 1;
async function initEnquiries() {
    const user = await CRM.checkAuth();
    if (!user) return;
    document.getElementById('userName').textContent = user.name;
    await loadEnquiries();
    document.getElementById('searchInput').addEventListener('input', CRM.debounce(() => { currentPage = 1; loadEnquiries(); }, 500));
}
async function loadEnquiries() {
    try {
        const params = new URLSearchParams({ page: currentPage, limit: 10 });
        const search = document.getElementById('searchInput').value;
        const status = document.getElementById('statusFilter').value;
        const type = document.getElementById('typeFilter').value;
        if (search) params.append('search', search);
        if (status) params.append('status', status);
        if (type) params.append('type', type);
        const response = await CRM.apiRequest(`/enquiries?${params}`);
        if (response.success) {
            displayEnquiries(response.data);
            displayPagination(response.pagination);
        }
    } catch (error) {
        console.error('Load enquiries error:', error);
    }
}
function displayEnquiries(enquiries) {
    const tbody = document.getElementById('enquiriesTableBody');
    if (enquiries.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">No enquiries found</td></tr>';
        return;
    }
    tbody.innerHTML = enquiries.map(e => `
        <tr>
            <td>${e.customer_name || '-'}</td>
            <td>${e.customer_contact || '-'}</td>
            <td>${e.type}</td>
            <td><span class="badge badge-${e.status === 'New' ? 'warning' : 'success'}">${e.status}</span></td>
            <td>${CRM.formatDate(e.created_at)}</td>
            <td>
                ${e.status === 'New' ? `<button class="btn btn-sm btn-success" onclick="convertToQuery(${e.id})"><i class="fas fa-exchange-alt"></i> Convert</button>` : ''}
                <button class="btn btn-sm btn-primary" onclick="viewEnquiry(${e.id})"><i class="fas fa-eye"></i></button>
                <button class="btn btn-sm btn-danger" onclick="deleteEnquiry(${e.id})"><i class="fas fa-trash"></i></button>
            </td>
        </tr>
    `).join('');
}
async function convertToQuery(id) {
    if (!confirm('Convert this enquiry to a query?')) return;
    try {
        const response = await CRM.apiRequest(`/enquiries/${id}/convert`, { method: 'POST', body: JSON.stringify({ priority: 'Medium', nature: 'Domestic' }) });
        if (response.success) {
            CRM.showAlert('Enquiry converted to query successfully', 'success');
            loadEnquiries();
        }
    } catch (error) {
        console.error('Convert enquiry error:', error);
    }
}
async function viewEnquiry(id) {
    try {
        const response = await CRM.apiRequest(`/enquiries/${id}`);
        if (response.success) {
            const e = response.data;
            document.getElementById('modalTitle').textContent = `Enquiry Details`;
            document.getElementById('enquiryModalBody').innerHTML = `
                <div class="row">
                    <div class="col-md-6"><strong>Customer:</strong> ${e.customer_name}</div>
                    <div class="col-md-6"><strong>Contact:</strong> ${e.customer_contact}</div>
                    <div class="col-md-6"><strong>Type:</strong> ${e.type}</div>
                    <div class="col-md-6"><strong>Status:</strong> ${e.status}</div>
                    <div class="col-md-12"><strong>Notes:</strong> ${e.notes || '-'}</div>
                </div>
            `;
            document.getElementById('enquiryModal').style.display = 'block';
        }
    } catch (error) {
        console.error('View enquiry error:', error);
    }
}
async function deleteEnquiry(id) {
    if (!confirm('Are you sure?')) return;
    try {
        const response = await CRM.apiRequest(`/enquiries/${id}`, { method: 'DELETE' });
        if (response.success) {
            CRM.showAlert('Enquiry deleted', 'success');
            loadEnquiries();
        }
    } catch (error) {
        console.error('Delete enquiry error:', error);
    }
}
function showAddEnquiryModal() {
    document.getElementById('modalTitle').textContent = 'Add Enquiry';
    document.getElementById('enquiryModalBody').innerHTML = `
        <form id="addEnquiryForm">
            <div class="form-group"><label>Customer Name</label><input type="text" class="form-control" id="addName" required></div>
            <div class="form-group"><label>Contact</label><input type="text" class="form-control" id="addContact" required></div>
            <div class="form-group"><label>Email</label><input type="email" class="form-control" id="addEmail"></div>
            <div class="form-group"><label>Type</label><select class="form-select" id="addType"><option>Group Tour</option><option>Flight Tickets</option></select></div>
            <div class="form-group"><label>Notes</label><textarea class="form-control" id="addNotes"></textarea></div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" onclick="closeModal('enquiryModal')">Cancel</button>
                <button type="button" class="btn btn-primary" onclick="addEnquiry()">Add</button>
            </div>
        </form>
    `;
    document.getElementById('enquiryModal').style.display = 'block';
}
async function addEnquiry() {
    try {
        const data = {
            name: document.getElementById('addName').value,
            contact: document.getElementById('addContact').value,
            email: document.getElementById('addEmail').value,
            type: document.getElementById('addType').value,
            notes: document.getElementById('addNotes').value
        };
        const response = await CRM.apiRequest('/enquiries', { method: 'POST', body: JSON.stringify(data) });
        if (response.success) {
            CRM.showAlert('Enquiry added successfully', 'success');
            closeModal('enquiryModal');
            loadEnquiries();
        }
    } catch (error) {
        console.error('Add enquiry error:', error);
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
function changePage(page) { currentPage = page; loadEnquiries(); }
function closeModal(id) { document.getElementById(id).style.display = 'none'; }
document.addEventListener('DOMContentLoaded', initEnquiries);
