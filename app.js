/**
 * Main Application Logic
 * Handles UI interactions and data flow
 */

// Global state
let currentView = 'loginView';
let currentUser = null;
let documents = [];
let tempEmail = '';
let selectedDocForShare = null;

/**
 * Initialize application
 */
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    setupEventListeners();
});

/**
 * Initialize app and check for existing session
 */
function initializeApp() {
    const user = supabaseService.getCurrentUser();
    if (user) {
        currentUser = user;
        showDashboard();
    } else {
        showView('loginView');
    }
}

/**
 * Setup event listeners for Enter key
 */
function setupEventListeners() {
    // Login view
    const loginEmail = document.getElementById('loginEmail');
    const loginPassword = document.getElementById('loginPassword');
    if (loginEmail && loginPassword) {
        loginEmail.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') login();
        });
        loginPassword.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') login();
        });
    }

    // Register view
    const registerAadhaar = document.getElementById('registerAadhaar');
    if (registerAadhaar) {
        registerAadhaar.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') register();
        });
    }

    // OTP view
    const otpInput = document.getElementById('otpInput');
    if (otpInput) {
        otpInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') verifyOTP();
        });
    }
}

/**
 * Show specific view
 * @param {string} viewId - View ID to show
 */
function showView(viewId) {
    // Hide all views
    document.querySelectorAll('.view').forEach(view => {
        view.classList.remove('active');
    });

    // Show target view
    const targetView = document.getElementById(viewId);
    if (targetView) {
        targetView.classList.add('active');
        currentView = viewId;
    }

    // Clear any previous alerts
    clearAlerts();
}

/**
 * Clear all alert messages
 */
function clearAlerts() {
    document.querySelectorAll('.alert').forEach(alert => {
        alert.classList.add('hidden');
        alert.textContent = '';
    });
}

/**
 * Show error message
 * @param {string} viewId - View ID
 * @param {string} message - Error message
 */
function showError(viewId, message) {
    clearAlerts();
    const errorEl = document.getElementById(`${viewId.replace('View', '')}Error`);
    if (errorEl) {
        errorEl.textContent = message;
        errorEl.classList.remove('hidden');
        
        // Auto-hide after 5 seconds
        setTimeout(() => {
            errorEl.classList.add('hidden');
        }, 5000);
    }
}

/**
 * Show success message
 * @param {string} viewId - View ID
 * @param {string} message - Success message
 */
function showSuccess(viewId, message) {
    clearAlerts();
    const successEl = document.getElementById(`${viewId.replace('View', '')}Success`);
    if (successEl) {
        successEl.textContent = message;
        successEl.classList.remove('hidden');
        
        // Auto-hide after 5 seconds
        setTimeout(() => {
            successEl.classList.add('hidden');
        }, 5000);
    }
}

/**
 * User Registration
 */
async function register() {
    const email = document.getElementById('registerEmail').value.trim();
    const password = document.getElementById('registerPassword').value;
    const aadhaar = document.getElementById('registerAadhaar').value.trim();

    // Validation
    if (!email || !password || !aadhaar) {
        showError('registerView', 'All fields are required');
        return;
    }

    if (aadhaar.length !== 12 || !/^\d+$/.test(aadhaar)) {
        showError('registerView', 'Aadhaar must be exactly 12 digits');
        return;
    }

    if (password.length < 6) {
        showError('registerView', 'Password must be at least 6 characters');
        return;
    }

    try {
        await supabaseService.signUp(email, password, aadhaar);
        tempEmail = email;
        showSuccess('registerView', 'Registration successful! OTP sent to your email (use 123456 for demo)');
        
        // Clear form
        document.getElementById('registerEmail').value = '';
        document.getElementById('registerPassword').value = '';
        document.getElementById('registerAadhaar').value = '';
        
        // Switch to OTP view after 2 seconds
        setTimeout(() => {
            showView('otpView');
        }, 2000);
    } catch (error) {
        showError('registerView', error.message);
    }
}

/**
 * Verify OTP
 */
async function verifyOTP() {
    const otp = document.getElementById('otpInput').value.trim();

    if (!otp) {
        showError('otpView', 'Please enter OTP');
        return;
    }

    if (!tempEmail) {
        showError('otpView', 'Session expired. Please register again');
        return;
    }

    try {
        await supabaseService.verifyOTP(tempEmail, otp);
        showSuccess('otpView', 'Account verified successfully! Redirecting to login...');
        
        // Clear OTP input
        document.getElementById('otpInput').value = '';
        
        // Switch to login view after 2 seconds
        setTimeout(() => {
            tempEmail = '';
            showView('loginView');
        }, 2000);
    } catch (error) {
        showError('otpView', error.message);
    }
}

/**
 * User Login
 */
async function login() {
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    if (!email || !password) {
        showError('loginView', 'Email and password are required');
        return;
    }

    try {
        const { user } = await supabaseService.signIn(email, password);
        currentUser = user;
        
        showSuccess('loginView', 'Login successful!');
        
        // Clear form
        document.getElementById('loginEmail').value = '';
        document.getElementById('loginPassword').value = '';
        
        // Show dashboard after brief delay
        setTimeout(() => {
            showDashboard();
        }, 1000);
    } catch (error) {
        showError('loginView', error.message);
    }
}

/**
 * User Logout
 */
async function logout() {
    if (confirm('Are you sure you want to logout?')) {
        await supabaseService.signOut();
        currentUser = null;
        documents = [];
        showView('loginView');
    }
}

/**
 * Show Dashboard
 */
async function showDashboard() {
    showView('dashboardView');
    
    // Update user email in navbar
    const userEmailEl = document.getElementById('userEmail');
    if (userEmailEl && currentUser) {
        userEmailEl.textContent = currentUser.email;
    }
    
    // Load documents
    await loadDocuments();
}

/**
 * Load user documents
 */
async function loadDocuments() {
    try {
        documents = await supabaseService.getDocuments(currentUser.id);
        renderDocuments();
    } catch (error) {
        showError('dashboardView', 'Failed to load documents');
        console.error('Load documents error:', error);
    }
}

/**
 * Render documents list
 */
function renderDocuments() {
    const documentsList = document.getElementById('documentsList');
    
    if (!documents || documents.length === 0) {
        documentsList.innerHTML = '<p class="empty-state">No documents uploaded yet</p>';
        return;
    }

    documentsList.innerHTML = documents.map(doc => `
        <div class="document-item" data-doc-id="${doc.id}">
            <div class="document-header">
                <div class="document-info">
                    <svg class="icon-file document-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                        <polyline points="14 2 14 8 20 8"></polyline>
                    </svg>
                    <div class="document-details">
                        <h3>${escapeHtml(doc.name)}</h3>
                        <p class="document-date">Uploaded: ${formatDate(doc.uploaded_at)}</p>
                        ${doc.shared_with && doc.shared_with.length > 0 ? 
                            `<p class="document-shared">Shared with ${doc.shared_with.length} user(s)</p>` : 
                            ''}
                    </div>
                </div>
                <div class="document-actions">
                    <button class="btn btn-icon" onclick="toggleShareSection('${doc.id}')" title="Share">
                        <svg class="icon-share" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                            <circle cx="18" cy="5" r="3"></circle>
                            <circle cx="6" cy="12" r="3"></circle>
                            <circle cx="18" cy="19" r="3"></circle>
                            <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
                            <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
                        </svg>
                    </button>
                    <button class="btn btn-icon danger" onclick="deleteDocument('${doc.id}')" title="Delete">
                        <svg class="icon-trash" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                    </button>
                </div>
            </div>
            <div id="share-${doc.id}" class="share-section hidden">
                <label>Share with Aadhaar Number:</label>
                <div class="share-input-group">
                    <input 
                        type="text" 
                        id="shareAadhaar-${doc.id}" 
                        class="form-control" 
                        placeholder="12-digit Aadhaar"
                        maxlength="12"
                        onkeypress="if(event.key==='Enter') shareDocument('${doc.id}')"
                    >
                    <button class="btn btn-success" onclick="shareDocument('${doc.id}')">Share</button>
                    <button class="btn btn-secondary" onclick="toggleShareSection('${doc.id}')">Cancel</button>
                </div>
            </div>
        </div>
    `).join('');
}

/**
 * Upload Document
 */
async function uploadDocument() {
    const fileInput = document.getElementById('fileInput');
    const file = fileInput.files[0];

    if (!file) {
        showError('dashboardView', 'Please select a file');
        return;
    }

    // Validate file type
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    if (!allowedTypes.includes(file.type)) {
        showError('dashboardView', 'Only PDF and image files are allowed');
        fileInput.value = '';
        return;
    }

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
        showError('dashboardView', 'File size must be less than 10MB');
        fileInput.value = '';
        return;
    }

    try {
        await supabaseService.uploadDocument(file, currentUser.id, currentUser.aadhaar);
        showSuccess('dashboardView', 'Document uploaded successfully!');
        
        // Clear file input
        fileInput.value = '';
        
        // Reload documents
        await loadDocuments();
    } catch (error) {
        showError('dashboardView', error.message);
        console.error('Upload error:', error);
    }
}

/**
 * Toggle share section visibility
 * @param {string} docId - Document ID
 */
function toggleShareSection(docId) {
    const shareSection = document.getElementById(`share-${docId}`);
    if (shareSection) {
        shareSection.classList.toggle('hidden');
        
        // Clear input when closing
        if (shareSection.classList.contains('hidden')) {
            const input = document.getElementById(`shareAadhaar-${docId}`);
            if (input) input.value = '';
        }
    }
}

/**
 * Share Document
 * @param {string} docId - Document ID
 */
async function shareDocument(docId) {
    const aadhaarInput = document.getElementById(`shareAadhaar-${docId}`);
    const targetAadhaar = aadhaarInput.value.trim();

    if (!targetAadhaar) {
        showError('dashboardView', 'Please enter Aadhaar number');
        return;
    }

    if (targetAadhaar.length !== 12 || !/^\d+$/.test(targetAadhaar)) {
        showError('dashboardView', 'Invalid Aadhaar number. Must be 12 digits');
        return;
    }

    if (targetAadhaar === currentUser.aadhaar) {
        showError('dashboardView', 'Cannot share with yourself');
        return;
    }

    try {
        await supabaseService.shareDocument(docId, targetAadhaar);
        showSuccess('dashboardView', 'Document shared successfully!');
        
        // Clear input and hide share section
        aadhaarInput.value = '';
        toggleShareSection(docId);
        
        // Reload documents
        await loadDocuments();
    } catch (error) {
        showError('dashboardView', error.message);
        console.error('Share error:', error);
    }
}

/**
 * Delete Document
 * @param {string} docId - Document ID
 */
async function deleteDocument(docId) {
    if (!confirm('Are you sure you want to delete this document? This action cannot be undone.')) {
        return;
    }

    try {
        await supabaseService.deleteDocument(docId);
        showSuccess('dashboardView', 'Document deleted successfully!');
        
        // Reload documents
        await loadDocuments();
    } catch (error) {
        showError('dashboardView', error.message);
        console.error('Delete error:', error);
    }
}

/**
 * Utility: Format date
 * @param {string} dateString - ISO date string
 * @returns {string} Formatted date
 */
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

/**
 * Utility: Escape HTML to prevent XSS
 * @param {string} text - Text to escape
 * @returns {string} Escaped text
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Restrict input to numbers only
 * Used for Aadhaar input fields
 */
document.addEventListener('input', (e) => {
    if (e.target.id === 'registerAadhaar' || e.target.id.startsWith('shareAadhaar-')) {
        e.target.value = e.target.value.replace(/\D/g, '');
    }
});