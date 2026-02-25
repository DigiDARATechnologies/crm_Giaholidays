/**
 * Queries Module JavaScript
 */

let currentPage = 1;
let currentFilters = {};

// Initialize queries page
async function initQueries() {
    const user = await CRM.checkAuth();
    if (!user) return;
    
    document.getElementById('userName').textContent = user.name;
    
    await loadBranches();
    await loadUsers();
    await loadQueries();
    
    // Setup search debounce
    document.getElementById('searchInput').addEventListener('input', 
        CRM.debounce(() => {
            currentPage = 1;
            loadQueries();
        }, 500)
    );
}

// Load branches for filter
async function loadBranches() {
    try {
        const response = await CRM.apiRequest('/branches');
        if (response.success) {
            const select = document.getElementById('branchFilter');
            response.data.forEach(branch => {
                const option = document.createElement('option');
                option.value = branch.id;
                option.textContent = branch.name;
                select.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Load branches error:', error);
    }
}

// Load users for assignment
async function loadUsers() {
    try {
        const response = await CRM.apiRequest('/users');
        if (response.success) {
            const select = document.getElementById('editAssignedTo');
            response.data.forEach(user => {
                const option = document.createElement('option');
                option.value = user.id;
                option.textContent = user.name;
                select.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Load users error:', error);
    }
}

// Load queries
async function loadQueries() {
    try {
        const search = document.getElementById('searchInput').value;
        const branch = document.getElementById('branchFilter').value;
        const stage = document.getElementById('stageFilter').value;
        const priority = document.getElementById('priorityFilter').value;
        
        const params = new URLSearchParams({
            page: currentPage,
            limit: 10
        });
        
        if (search) params.append('search', search);
        if (branch) params.append('branch', branch);
        if (stage) params.append('stage', stage);
        if (priority) params.append('priority', priority);
        
        const response = await CRM.apiRequest(`/queries?${params}`);
        
        if (response.success) {
            displayQueries(response.data);
            displayPagination(response.pagination);
        } else {
            CRM.showAlert('Failed to load queries', 'danger');
        }
    } catch (error) {
        console.error('Load queries error:', error);
        CRM.showAlert('Error loading queries', 'danger');
    }
}

// Display queries in table
function displayQueries(queries) {
    const tbody = document.getElementById('queriesTableBody');
    
    if (queries.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="text-center">No queries found</td></tr>';
        return;
    }
    
    tbody.innerHTML = queries.map(query => `
        <tr>
            <td>${query.customer_name || '-'}</td>
            <td>${query.customer_contact || '-'}</td>
            <td>
                <select class="form-select form-select-sm" onchange="updateStage(${query.id}, this.value)">
                    <option value="New" ${query.stage === 'New' ? 'selected' : ''}>New</option>
                    <option value="Follow-up" ${query.stage === 'Follow-up' ? 'selected' : ''}>Follow-up</option>
                    <option value="Converted" ${query.stage === 'Converted' ? 'selected' : ''}>Converted</option>
                    <option value="Closed" ${query.stage === 'Closed' ? 'selected' : ''}>Closed</option>
                </select>
            </td>
            <td><span class="badge badge-${getPriorityClass(query.priority)}">${query.priority}</span></td>
            <td>${query.nature}</td>
            <td>${query.source || '-'}</td>
            <td>${query.assigned_to_name || 'Unassigned'}</td>
            <td>${query.branch_name || '-'}</td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="editQuery(${query.id})">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-sm btn-danger" onclick="deleteQuery(${query.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

// Get priority badge class
function getPriorityClass(priority) {
    const classes = {
        'Low': 'info',
        'Medium': 'warning',
        'High': 'danger'
    };
    return classes[priority] || 'secondary';
}

// Update stage inline
async function updateStage(id, stage) {
    try {
        const response = await CRM.apiRequest(`/queries/${id}`, {
            method: 'PUT',
            body: JSON.stringify({ stage })
        });
        
        if (response.success) {
            CRM.showAlert('Stage updated successfully', 'success');
            loadQueries();
        }
    } catch (error) {
        console.error('Update stage error:', error);
    }
}

// Edit query
async function editQuery(id) {
    try {
        const response = await CRM.apiRequest(`/queries/${id}`);
        
        if (response.success) {
            const query = response.data;
            document.getElementById('editQueryId').value = query.id;
            document.getElementById('editStage').value = query.stage;
            document.getElementById('editPriority').value = query.priority;
            document.getElementById('editNature').value = query.nature;
            document.getElementById('editSource').value = query.source || '';
            document.getElementById('editAssignedTo').value = query.assigned_to || '';
            document.getElementById('editNotes').value = query.notes || '';
            
            document.getElementById('editModal').style.display = 'block';
        }
    } catch (error) {
        console.error('Edit query error:', error);
    }
}

// Save query
async function saveQuery() {
    try {
        const id = document.getElementById('editQueryId').value;
        const data = {
            stage: document.getElementById('editStage').value,
            priority: document.getElementById('editPriority').value,
            nature: document.getElementById('editNature').value,
            source: document.getElementById('editSource').value,
            assigned_to: document.getElementById('editAssignedTo').value || null,
            notes: document.getElementById('editNotes').value
        };
        
        const response = await CRM.apiRequest(`/queries/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
        
        if (response.success) {
            CRM.showAlert('Query updated successfully', 'success');
            closeModal('editModal');
            loadQueries();
        } else {
            CRM.showAlert(response.message || 'Failed to update query', 'danger');
        }
    } catch (error) {
        console.error('Save query error:', error);
        CRM.showAlert('Error updating query', 'danger');
    }
}

// Delete query
async function deleteQuery(id) {
    if (!confirm('Are you sure you want to delete this query?')) return;
    
    try {
        const response = await CRM.apiRequest(`/queries/${id}`, {
            method: 'DELETE'
        });
        
        if (response.success) {
            CRM.showAlert('Query deleted successfully', 'success');
            loadQueries();
        }
    } catch (error) {
        console.error('Delete query error:', error);
    }
}

// Export CSV
async function exportCSV() {
    try {
        const branch = document.getElementById('branchFilter').value;
        const stage = document.getElementById('stageFilter').value;
        const priority = document.getElementById('priorityFilter').value;
        
        const params = new URLSearchParams();
        if (branch) params.append('branch', branch);
        if (stage) params.append('stage', stage);
        if (priority) params.append('priority', priority);
        
        window.location.href = `/api/queries/export/csv?${params}`;
    } catch (error) {
        console.error('Export CSV error:', error);
    }
}

// Display pagination
function displayPagination(pagination) {
    const container = document.getElementById('pagination');
    
    if (pagination.pages <= 1) {
        container.innerHTML = '';
        return;
    }
    
    let html = '<ul class="pagination">';
    
    // Previous button
    html += `<li><a href="#" onclick="changePage(${currentPage - 1}); return false;" ${currentPage === 1 ? 'style="pointer-events: none; opacity: 0.5;"' : ''}>Previous</a></li>`;
    
    // Page numbers
    for (let i = 1; i <= pagination.pages; i++) {
        if (i === 1 || i === pagination.pages || (i >= currentPage - 2 && i <= currentPage + 2)) {
            html += `<li><a href="#" onclick="changePage(${i}); return false;" class="${i === currentPage ? 'active' : ''}">${i}</a></li>`;
        } else if (i === currentPage - 3 || i === currentPage + 3) {
            html += `<li><span>...</span></li>`;
        }
    }
    
    // Next button
    html += `<li><a href="#" onclick="changePage(${currentPage + 1}); return false;" ${currentPage === pagination.pages ? 'style="pointer-events: none; opacity: 0.5;"' : ''}>Next</a></li>`;
    
    html += '</ul>';
    container.innerHTML = html;
}

// Change page
function changePage(page) {
    currentPage = page;
    loadQueries();
    window.scrollTo(0, 0);
}

// Close modal
function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

// Close modal when clicking outside
window.onclick = function(event) {
    const modals = document.querySelectorAll('.modal');
    modals.forEach(modal => {
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    });
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', initQueries);
