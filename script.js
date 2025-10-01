// Image Gallery and Storage Application
class ImageGallery {
    constructor() {
        this.images = [];
        this.currentFilter = 'newest';
        this.searchQuery = '';
        this.init();
    }

    init() {
        this.loadImages();
        this.setupEventListeners();
        this.renderGallery();
        this.showPage('gallery');
    }

    // Local Storage Management
    saveImages() {
        localStorage.setItem('bb_art_gallery_images', JSON.stringify(this.images));
    }

    loadImages() {
        const stored = localStorage.getItem('bb_art_gallery_images');
        this.images = stored ? JSON.parse(stored) : [];
    }

    // Navigation
    showPage(pageId) {
        // Update nav links
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });
        document.querySelector(`[data-page="${pageId}"]`).classList.add('active');

        // Show/hide pages
        document.querySelectorAll('.page').forEach(page => {
            page.classList.remove('active');
        });
        document.getElementById(pageId).classList.add('active');

        // Update URL hash
        window.location.hash = pageId;
    }

    // Event Listeners
    setupEventListeners() {
        // Navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const pageId = e.target.getAttribute('data-page');
                this.showPage(pageId);
            });
        });

        // Search and Filter
        const searchInput = document.getElementById('search-input');
        const sortSelect = document.getElementById('sort-select');
        
        searchInput.addEventListener('input', (e) => {
            this.searchQuery = e.target.value.toLowerCase();
            this.renderGallery();
        });

        sortSelect.addEventListener('change', (e) => {
            this.currentFilter = e.target.value;
            this.renderGallery();
        });

        // File Upload
        this.setupUploadListeners();

        // Modal
        this.setupModalListeners();

        // Handle browser back/forward
        window.addEventListener('hashchange', () => {
            const page = window.location.hash.substring(1) || 'gallery';
            this.showPage(page);
        });
    }

    setupUploadListeners() {
        const uploadZone = document.getElementById('upload-zone');
        const fileInput = document.getElementById('file-input');
        const uploadBtn = document.getElementById('upload-btn');
        const clearBtn = document.getElementById('clear-btn');

        // File input change
        fileInput.addEventListener('change', (e) => {
            this.handleFiles(e.target.files);
        });

        // Drag and drop
        uploadZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadZone.classList.add('dragover');
        });

        uploadZone.addEventListener('dragleave', () => {
            uploadZone.classList.remove('dragover');
        });

        uploadZone.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadZone.classList.remove('dragover');
            this.handleFiles(e.dataTransfer.files);
        });

        // Click to upload
        uploadZone.addEventListener('click', () => {
            fileInput.click();
        });

        // Upload button
        uploadBtn.addEventListener('click', () => {
            this.uploadPendingImages();
        });

        // Clear button
        clearBtn.addEventListener('click', () => {
            this.clearPendingImages();
        });
    }

    setupModalListeners() {
        const modal = document.getElementById('image-modal');
        const closeBtn = modal.querySelector('.close');
        const downloadBtn = document.getElementById('download-btn');
        const deleteBtn = document.getElementById('delete-btn');

        closeBtn.addEventListener('click', () => {
            this.closeModal();
        });

        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                this.closeModal();
            }
        });

        downloadBtn.addEventListener('click', () => {
            this.downloadImage();
        });

        deleteBtn.addEventListener('click', () => {
            this.deleteImage();
        });

        // Keyboard navigation
        document.addEventListener('keydown', (e) => {
            if (modal.style.display === 'flex') {
                if (e.key === 'Escape') {
                    this.closeModal();
                }
            }
        });
    }

    // File Handling
    handleFiles(files) {
        const fileArray = Array.from(files).filter(file => file.type.startsWith('image/'));
        
        if (fileArray.length === 0) {
            alert('Please select valid image files.');
            return;
        }

        this.pendingFiles = fileArray;
        this.showUploadPreview();
    }

    showUploadPreview() {
        const previewContainer = document.getElementById('upload-preview');
        const actionsContainer = document.getElementById('upload-actions');
        
        previewContainer.innerHTML = '';
        
        this.pendingFiles.forEach((file, index) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const previewItem = document.createElement('div');
                previewItem.className = 'preview-item';
                previewItem.innerHTML = `
                    <img src="${e.target.result}" alt="${file.name}">
                    <button class="remove-btn" onclick="gallery.removePendingFile(${index})">×</button>
                    <div class="file-info">
                        <div>${file.name}</div>
                        <div>${this.formatFileSize(file.size)}</div>
                    </div>
                `;
                previewContainer.appendChild(previewItem);
            };
            reader.readAsDataURL(file);
        });

        previewContainer.style.display = 'grid';
        actionsContainer.style.display = 'block';
    }

    removePendingFile(index) {
        this.pendingFiles.splice(index, 1);
        if (this.pendingFiles.length === 0) {
            this.clearPendingImages();
        } else {
            this.showUploadPreview();
        }
    }

    clearPendingImages() {
        this.pendingFiles = [];
        document.getElementById('upload-preview').style.display = 'none';
        document.getElementById('upload-actions').style.display = 'none';
        document.getElementById('file-input').value = '';
    }

    uploadPendingImages() {
        if (!this.pendingFiles || this.pendingFiles.length === 0) return;

        const uploadBtn = document.getElementById('upload-btn');
        uploadBtn.textContent = 'Uploading...';
        uploadBtn.disabled = true;

        this.pendingFiles.forEach(file => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const image = {
                    id: Date.now() + Math.random(),
                    name: file.name,
                    size: file.size,
                    type: file.type,
                    dataUrl: e.target.result,
                    uploadDate: new Date().toISOString(),
                    tags: []
                };
                
                this.images.push(image);
                this.saveImages();
                
                // Check if all files are processed
                if (this.images.filter(img => img.uploadDate === image.uploadDate).length === this.pendingFiles.length) {
                    this.clearPendingImages();
                    uploadBtn.textContent = 'Upload Images';
                    uploadBtn.disabled = false;
                    this.renderGallery();
                    this.showPage('gallery');
                    this.showNotification(`Successfully uploaded ${this.pendingFiles.length} image(s)!`);
                }
            };
            reader.readAsDataURL(file);
        });
    }

    // Gallery Rendering
    renderGallery() {
        const galleryGrid = document.getElementById('gallery-grid');
        const emptyState = document.getElementById('empty-gallery');
        
        let filteredImages = this.getFilteredImages();
        
        if (filteredImages.length === 0) {
            galleryGrid.style.display = 'none';
            emptyState.style.display = 'block';
            return;
        }

        galleryGrid.style.display = 'grid';
        emptyState.style.display = 'none';
        
        galleryGrid.innerHTML = filteredImages.map(image => `
            <div class="gallery-item" onclick="gallery.openModal('${image.id}')">
                <img src="${image.dataUrl}" alt="${image.name}" loading="lazy">
                <div class="gallery-item-info">
                    <h3>${image.name}</h3>
                    <p>Size: ${this.formatFileSize(image.size)}</p>
                    <p>Uploaded: ${new Date(image.uploadDate).toLocaleDateString()}</p>
                    <div class="gallery-item-actions" onclick="event.stopPropagation()">
                        <button class="btn-primary" onclick="gallery.downloadImageById('${image.id}')">
                            <i class="fas fa-download"></i>
                        </button>
                        <button class="btn-danger" onclick="gallery.deleteImageById('${image.id}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `).join('');
    }

    getFilteredImages() {
        let filtered = this.images.slice();

        // Apply search filter
        if (this.searchQuery) {
            filtered = filtered.filter(image => 
                image.name.toLowerCase().includes(this.searchQuery) ||
                (image.tags && image.tags.some(tag => tag.toLowerCase().includes(this.searchQuery)))
            );
        }

        // Apply sorting
        switch (this.currentFilter) {
            case 'newest':
                filtered.sort((a, b) => new Date(b.uploadDate) - new Date(a.uploadDate));
                break;
            case 'oldest':
                filtered.sort((a, b) => new Date(a.uploadDate) - new Date(b.uploadDate));
                break;
            case 'name':
                filtered.sort((a, b) => a.name.localeCompare(b.name));
                break;
            case 'size':
                filtered.sort((a, b) => b.size - a.size);
                break;
        }

        return filtered;
    }

    // Modal Functions
    openModal(imageId) {
        const image = this.images.find(img => img.id == imageId);
        if (!image) return;

        const modal = document.getElementById('image-modal');
        const modalImage = document.getElementById('modal-image');
        const modalTitle = document.getElementById('modal-title');
        
        modalImage.src = image.dataUrl;
        modalImage.alt = image.name;
        modalTitle.textContent = image.name;
        
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
        
        // Store current image for modal actions
        this.currentModalImage = image;
    }

    closeModal() {
        const modal = document.getElementById('image-modal');
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
        this.currentModalImage = null;
    }

    downloadImage() {
        if (!this.currentModalImage) return;
        
        const link = document.createElement('a');
        link.href = this.currentModalImage.dataUrl;
        link.download = this.currentModalImage.name;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    downloadImageById(imageId) {
        const image = this.images.find(img => img.id == imageId);
        if (!image) return;
        
        const link = document.createElement('a');
        link.href = image.dataUrl;
        link.download = image.name;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    deleteImage() {
        if (!this.currentModalImage) return;
        
        if (confirm('Are you sure you want to delete this image?')) {
            this.deleteImageById(this.currentModalImage.id);
            this.closeModal();
        }
    }

    deleteImageById(imageId) {
        this.images = this.images.filter(img => img.id != imageId);
        this.saveImages();
        this.renderGallery();
        this.showNotification('Image deleted successfully!');
    }

    // Utility Functions
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    showNotification(message, type = 'success') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        // Style the notification
        Object.assign(notification.style, {
            position: 'fixed',
            top: '20px',
            right: '20px',
            padding: '1rem 1.5rem',
            background: type === 'success' ? '#28a745' : '#dc3545',
            color: 'white',
            borderRadius: '5px',
            boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
            zIndex: '9999',
            transform: 'translateX(400px)',
            transition: 'transform 0.3s ease'
        });

        document.body.appendChild(notification);

        // Animate in
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 100);

        // Remove after delay
        setTimeout(() => {
            notification.style.transform = 'translateX(400px)';
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }

    // Export/Import Functions
    exportGallery() {
        const dataStr = JSON.stringify(this.images, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
        
        const exportFileDefaultName = `bb_art_gallery_${new Date().toISOString().split('T')[0]}.json`;
        
        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();
    }

    importGallery(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedImages = JSON.parse(e.target.result);
                if (Array.isArray(importedImages)) {
                    this.images = [...this.images, ...importedImages];
                    this.saveImages();
                    this.renderGallery();
                    this.showNotification(`Imported ${importedImages.length} images successfully!`);
                }
            } catch (error) {
                this.showNotification('Failed to import gallery file!', 'error');
            }
        };
        reader.readAsText(file);
    }
}

// Initialize the gallery when DOM is loaded
let gallery;
document.addEventListener('DOMContentLoaded', () => {
    gallery = new ImageGallery();
    
    // Handle initial hash
    const initialPage = window.location.hash.substring(1) || 'gallery';
    gallery.showPage(initialPage);
});