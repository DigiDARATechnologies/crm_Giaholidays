/**
 * Announcements Module JavaScript
 */

let currentPage = 1;
let currentUser = null;

async function initAnnouncements() {
    currentUser = await CRM.checkAuth();
    if (!currentUser) return;
    
    document.getElementById('userName').textContent = currentUser.name;
    
    // Show admin section only for admins
    if (currentUser.role === 'admin') {
        document.getElementById('adminSection').style.display = 'block';
    }
    
    await loadAnnouncements();
}

async function loadAnnouncements() {
    try {
        const params = new URLSearchParams({ page: currentPage, limit: 10 });
        const response = await CRM.apiRequest(`/announcements?${params}`);
        
        if (response.success) {
            displayAnnouncements(response.data);
            displayPagination(response.pagination);
        }
    } catch (error) {
        console.error('Load announcements error:', error);
    }
}

function displayAnnouncements(announcements) {
    const tbody = document.getElementById('announcementsTableBody');
    
    if (announcements.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">No announcements found</td></tr>';
        return;
    }
    
    tbody.innerHTML = announcements.map(a => `
        <tr>
            <td>${a.message.substring(0, 100)}${a.message.length > 100 ? '...' : ''}</td>
            <td>${a.file_path ? `<a href="/uploads/${a.file_path}" target="_blank"><i class="fas fa-file"></i> View</a>` : '-'}</td>
            <td>${a.sent_by_name || '-'}</td>
            <td>${a.total_recipients || 0}</td>
            <td>${CRM.formatDate(a.created_at)}</td>
            <td>
                <button class="btn btn-sm btn-info" onclick="viewLogs(${a.id})">
                    <i class="fas fa-list"></i> View Logs
                </button>
            </td>
        </tr>
    `).join('');
}

async function sendAnnouncement() {
    const message = document.getElementById('announcementMessage').value;
    const fileInput = document.getElementById('announcementFile');
    
    if (!message) {
        CRM.showAlert('Message is required', 'danger');
        return;
    }
    
    if (!confirm('Are you sure you want to send this announcement to all customers?')) {
        return;
    }
    
    try {
        const formData = new FormData();
        formData.append('message', message);
        if (fileInput.files.length > 0) {
            formData.append('file', fileInput.files[0]);
        }
        
        const response = await fetch('/api/announcements/send', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            CRM.showAlert(data.message, 'success');
            document.getElementById('announcementForm').reset();
            loadAnnouncements();
        } else {
            CRM.showAlert(data.message || 'Failed to send announcement', 'danger');
        }
    } catch (error) {
        console.error('Send announcement error:', error);
        CRM.showAlert('Error sending announcement', 'danger');
    }
}

async function viewLogs(id) {
    try {
        const response = await CRM.apiRequest(`/announcements/${id}/logs`);
        
        if (response.success) {
            const logs = response.data;
            document.getElementById('logsModalBody').innerHTML = `
                <div class="table-container">
                    <table class="table">
                        <thead>
                            <tr><th>Customer Name</th><th>Contact</th><th>Status</th><th>Sent At</th></tr>
                        </thead>
                        <tbody>
                            ${logs.length > 0 ? 
                                logs.map(l => `
                                    <tr>
                                        <td>${l.customer_name || '-'}</td>
                                        <td>${l.customer_contact || '-'}</td>
                                        <td><span class="badge badge-${l.status === 'sent' ? 'success' : 'warning'}">${l.status}</span></td>
                                        <td>${l.sent_at ? CRM.formatDateTime(l.sent_at) : '-'}</td>
                                    </tr>
                                `).join('') :
                                '<tr><td colspan="4" class="text-center">No logs found</td></tr>'
                            }
                        </tbody>
                    </table>
                </div>
            `;
            document.getElementById('logsModal').style.display = 'block';
        }
    } catch (error) {
        console.error('View logs error:', error);
    }
}

function displayPagination(pagination) {
    const container = document.getElementById('pagination');
    
    if (!pagination || pagination.pages <= 1) {
        container.innerHTML = '';
        return;
    }
    
    let html = '<ul class="pagination">';
    html += `<li><a href="#" onclick="changePage(${currentPage - 1}); return false;" ${currentPage === 1 ? 'style="pointer-events: none; opacity: 0.5;"' : ''}>Previous</a></li>`;
    
    for (let i = 1; i <= pagination.pages; i++) {
        if (i === 1 || i === pagination.pages || (i >= currentPage - 2 && i <= currentPage + 2)) {
            html += `<li><a href="#" onclick="changePage(${i}); return false;" class="${i === currentPage ? 'active' : ''}">${i}</a></li>`;
        } else if (i === currentPage - 3 || i === currentPage + 3) {
            html += `<li><span>...</span></li>`;
        }
    }
    
    html += `<li><a href="#" onclick="changePage(${currentPage + 1}); return false;" ${currentPage === pagination.pages ? 'style="pointer-events: none; opacity: 0.5;"' : ''}>Next</a></li>`;
    html += '</ul>';
    container.innerHTML = html;
}

function changePage(page) {
    currentPage = page;
    loadAnnouncements();
    window.scrollTo(0, 0);
}

function closeModal(id) {
    document.getElementById(id).style.display = 'none';
}

window.onclick = function(event) {
    const modals = document.querySelectorAll('.modal');
    modals.forEach(modal => {
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    });
}

document.addEventListener('DOMContentLoaded', initAnnouncements);
