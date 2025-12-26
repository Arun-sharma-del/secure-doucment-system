/**
 * Supabase Service
 * Handles all database operations and authentication
 */

class SupabaseService {
    constructor() {
        if (USE_DEMO_MODE) {
            this.initDemoMode();
        } else {
            this.initSupabase();
        }
    }

    /**
     * Initialize real Supabase client
     */
    initSupabase() {
        this.supabase = supabase.createClient(
            SUPABASE_CONFIG.url,
            SUPABASE_CONFIG.anonKey
        );
        this.currentUser = null;
    }

    /**
     * Initialize demo mode with localStorage
     */
    initDemoMode() {
        this.users = JSON.parse(localStorage.getItem('users') || '[]');
        this.documents = JSON.parse(localStorage.getItem('documents') || '[]');
        this.currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
    }

    /**
     * User Registration
     * @param {string} email - User email
     * @param {string} password - User password
     * @param {string} aadhaar - Aadhaar number
     * @returns {Promise<Object>} User data or error
     */
    async signUp(email, password, aadhaar) {
        if (USE_DEMO_MODE) {
            return this.signUpDemo(email, password, aadhaar);
        }

        try {
            // Check if user already exists
            const { data: existingUser } = await this.supabase
                .from('users')
                .select('*')
                .eq('email', email)
                .single();

            if (existingUser) {
                throw new Error('User already exists');
            }

            // Insert new user
            const { data, error } = await this.supabase
                .from('users')
                .insert([{ email, password, aadhaar, verified: false }])
                .select()
                .single();

            if (error) throw error;

            return { user: data, error: null };
        } catch (error) {
            throw new Error(error.message || 'Registration failed');
        }
    }

    /**
     * Demo mode sign up
     */
    signUpDemo(email, password, aadhaar) {
        const exists = this.users.find(u => u.email === email);
        if (exists) throw new Error('User already exists');

        const user = {
            id: Date.now().toString(),
            email,
            password,
            aadhaar,
            verified: false,
            created_at: new Date().toISOString()
        };

        this.users.push(user);
        localStorage.setItem('users', JSON.stringify(this.users));
        return { user, error: null };
    }

    /**
     * User Login
     * @param {string} email - User email
     * @param {string} password - User password
     * @returns {Promise<Object>} User data or error
     */
    async signIn(email, password) {
        if (USE_DEMO_MODE) {
            return this.signInDemo(email, password);
        }

        try {
            const { data, error } = await this.supabase
                .from('users')
                .select('*')
                .eq('email', email)
                .eq('password', password)
                .single();

            if (error || !data) throw new Error('Invalid credentials');
            if (!data.verified) throw new Error('Please verify OTP first');

            this.currentUser = data;
            return { user: data, error: null };
        } catch (error) {
            throw new Error(error.message || 'Login failed');
        }
    }

    /**
     * Demo mode sign in
     */
    signInDemo(email, password) {
        const user = this.users.find(u => u.email === email && u.password === password);
        if (!user) throw new Error('Invalid credentials');
        if (!user.verified) throw new Error('Please verify OTP first');

        this.currentUser = user;
        localStorage.setItem('currentUser', JSON.stringify(user));
        return { user, error: null };
    }

    /**
     * User Logout
     */
    async signOut() {
        this.currentUser = null;
        if (USE_DEMO_MODE) {
            localStorage.removeItem('currentUser');
        }
    }

    /**
     * Verify OTP
     * @param {string} email - User email
     * @param {string} otp - OTP code
     * @returns {Promise<Object>} Success or error
     */
    async verifyOTP(email, otp) {
        if (USE_DEMO_MODE) {
            return this.verifyOTPDemo(email, otp);
        }

        try {
            // In production, verify with actual OTP service
            if (otp === '123456') {
                const { data, error } = await this.supabase
                    .from('users')
                    .update({ verified: true })
                    .eq('email', email)
                    .select()
                    .single();

                if (error) throw error;
                return { success: true };
            } else {
                throw new Error('Invalid OTP');
            }
        } catch (error) {
            throw new Error(error.message || 'OTP verification failed');
        }
    }

    /**
     * Demo mode OTP verification
     */
    verifyOTPDemo(email, otp) {
        const user = this.users.find(u => u.email === email);
        if (user && otp === '123456') {
            user.verified = true;
            localStorage.setItem('users', JSON.stringify(this.users));
            return { success: true };
        }
        throw new Error('Invalid OTP');
    }

    /**
     * Upload Document
     * @param {File} file - File to upload
     * @param {string} userId - User ID
     * @param {string} aadhaar - Aadhaar number
     * @returns {Promise<Object>} Document data or error
     */
    async uploadDocument(file, userId, aadhaar) {
        if (USE_DEMO_MODE) {
            return this.uploadDocumentDemo(file, userId, aadhaar);
        }

        try {
            // Upload file to storage
            const fileName = `${userId}/${Date.now()}_${file.name}`;
            const { data: fileData, error: uploadError } = await this.supabase.storage
                .from(SUPABASE_CONFIG.bucketName)
                .upload(fileName, file);

            if (uploadError) throw uploadError;

            // Get public URL
            const { data: { publicUrl } } = this.supabase.storage
                .from(SUPABASE_CONFIG.bucketName)
                .getPublicUrl(fileName);

            // Save document metadata
            const { data, error } = await this.supabase
                .from('documents')
                .insert([{
                    name: file.name,
                    user_id: userId,
                    aadhaar: aadhaar,
                    file_url: publicUrl,
                    shared_with: []
                }])
                .select()
                .single();

            if (error) throw error;

            return { data, error: null };
        } catch (error) {
            throw new Error(error.message || 'Upload failed');
        }
    }

    /**
     * Demo mode document upload
     */
    uploadDocumentDemo(file, userId, aadhaar) {
        const doc = {
            id: Date.now().toString(),
            name: file.name,
            user_id: userId,
            aadhaar: aadhaar,
            file_url: URL.createObjectURL(file),
            shared_with: [],
            uploaded_at: new Date().toISOString()
        };

        this.documents.push(doc);
        localStorage.setItem('documents', JSON.stringify(this.documents));
        return { data: doc, error: null };
    }

    /**
     * Get User Documents
     * @param {string} userId - User ID
     * @returns {Promise<Array>} List of documents
     */
    async getDocuments(userId) {
        if (USE_DEMO_MODE) {
            return this.documents.filter(d => d.user_id === userId);
        }

        try {
            const { data, error } = await this.supabase
                .from('documents')
                .select('*')
                .eq('user_id', userId)
                .order('uploaded_at', { ascending: false });

            if (error) throw error;

            return data || [];
        } catch (error) {
            console.error('Error fetching documents:', error);
            return [];
        }
    }

    /**
     * Share Document
     * @param {string} docId - Document ID
     * @param {string} targetAadhaar - Target Aadhaar number
     * @returns {Promise<Object>} Success or error
     */
    async shareDocument(docId, targetAadhaar) {
        if (USE_DEMO_MODE) {
            return this.shareDocumentDemo(docId, targetAadhaar);
        }

        try {
            // Get current document
            const { data: doc, error: fetchError } = await this.supabase
                .from('documents')
                .select('shared_with')
                .eq('id', docId)
                .single();

            if (fetchError) throw fetchError;

            // Add new Aadhaar to shared_with array
            const sharedWith = doc.shared_with || [];
            if (!sharedWith.includes(targetAadhaar)) {
                sharedWith.push(targetAadhaar);
            }

            // Update document
            const { error: updateError } = await this.supabase
                .from('documents')
                .update({ shared_with: sharedWith })
                .eq('id', docId);

            if (updateError) throw updateError;

            return { success: true };
        } catch (error) {
            throw new Error(error.message || 'Sharing failed');
        }
    }

    /**
     * Demo mode share document
     */
    shareDocumentDemo(docId, targetAadhaar) {
        const doc = this.documents.find(d => d.id === docId);
        if (doc && !doc.shared_with.includes(targetAadhaar)) {
            doc.shared_with.push(targetAadhaar);
            localStorage.setItem('documents', JSON.stringify(this.documents));
        }
        return { success: true };
    }

    /**
     * Delete Document
     * @param {string} docId - Document ID
     * @returns {Promise<Object>} Success or error
     */
    async deleteDocument(docId) {
        if (USE_DEMO_MODE) {
            return this.deleteDocumentDemo(docId);
        }

        try {
            // Get document to find file URL
            const { data: doc } = await this.supabase
                .from('documents')
                .select('file_url')
                .eq('id', docId)
                .single();

            // Delete from storage if file exists
            if (doc && doc.file_url) {
                const fileName = doc.file_url.split('/').pop();
                await this.supabase.storage
                    .from(SUPABASE_CONFIG.bucketName)
                    .remove([fileName]);
            }

            // Delete document record
            const { error } = await this.supabase
                .from('documents')
                .delete()
                .eq('id', docId);

            if (error) throw error;

            return { success: true };
        } catch (error) {
            throw new Error(error.message || 'Delete failed');
        }
    }

    /**
     * Demo mode delete document
     */
    deleteDocumentDemo(docId) {
        this.documents = this.documents.filter(d => d.id !== docId);
        localStorage.setItem('documents', JSON.stringify(this.documents));
        return { success: true };
    }

    /**
     * Get Current User
     * @returns {Object|null} Current user or null
     */
    getCurrentUser() {
        return this.currentUser;
    }
}

// Initialize service
const supabaseService = new SupabaseService();
