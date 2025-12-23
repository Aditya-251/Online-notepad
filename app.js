document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const noteTitle = document.getElementById('noteTitle');
    const noteContent = document.getElementById('noteContent');
    const saveButton = document.getElementById('saveNote');
    const newButton = document.getElementById('newNote');
    const deleteButton = document.getElementById('deleteNote');
    const noteList = document.getElementById('noteList');
    const searchInput = document.getElementById('searchNotes');
    const viewModeButton = document.getElementById('viewMode');
    const themeToggle = document.getElementById('themeToggle');
    const preview = document.getElementById('preview');
    const wordCountEl = document.getElementById('wordCount');
    const lastSavedEl = document.getElementById('lastSaved');
    const statusMessageEl = document.getElementById('statusMessage');
    const noteCountEl = document.getElementById('noteCount');

    let currentNoteId = null;
    let isPreviewMode = false;
    let saveTimeout;

    // Initialize the app
    function init() {
        // Load saved theme
        const savedTheme = localStorage.getItem('theme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
        updateThemeIcon(savedTheme);
        
        // Load notes
        loadNotes();
        setupEventListeners();
        updateWordCount();
    }

    // Set up event listeners
    function setupEventListeners() {
        // Button events
        saveButton.addEventListener('click', saveNote);
        newButton.addEventListener('click', createNewNote);
        deleteButton.addEventListener('click', deleteCurrentNote);
        viewModeButton.addEventListener('click', togglePreviewMode);
        themeToggle.addEventListener('click', toggleTheme);
        
        // Input events
        noteTitle.addEventListener('input', handleContentChange);
        noteContent.addEventListener('input', handleContentChange);
        searchInput.addEventListener('input', handleSearch);
        
        // Keyboard shortcuts
        document.addEventListener('keydown', handleKeyboardShortcuts);
        
        // Auto-save when content changes (with debounce)
        const saveFields = [noteTitle, noteContent];
        saveFields.forEach(field => {
            field.addEventListener('input', () => {
                clearTimeout(saveTimeout);
                saveTimeout = setTimeout(saveNote, 1000);
            });
        });
    }

    // Handle keyboard shortcuts
    function handleKeyboardShortcuts(e) {
        // Save: Ctrl+S or Cmd+S
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
            e.preventDefault();
            saveNote();
        }
        // New note: Ctrl+N or Cmd+N
        if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
            e.preventDefault();
            createNewNote();
        }
        // Toggle preview: Ctrl+P or Cmd+P
        if ((e.ctrlKey || e.metaKey) && e.key === 'p') {
            e.preventDefault();
            togglePreviewMode();
        }
        // Toggle theme: Ctrl+T or Cmd+T
        if ((e.ctrlKey || e.metaKey) && e.key === 't') {
            e.preventDefault();
            toggleTheme();
        }
    }

    // Handle content changes
    function handleContentChange() {
        updateWordCount();
        renderPreview();
        showStatus('Editing...', 'info');
    }

    // Update word and character count
    function updateWordCount() {
        const text = noteContent.value;
        const charCount = text.length;
        const wordCount = text.trim() === '' ? 0 : text.trim().split(/\s+/).length;
        wordCountEl.textContent = `${wordCount} words • ${charCount} chars`;
    }

    // Toggle between edit and preview mode
    function togglePreviewMode() {
        isPreviewMode = !isPreviewMode;
        
        if (isPreviewMode) {
            noteContent.classList.add('hidden');
            preview.classList.add('active');
            viewModeButton.innerHTML = '<i class="fas fa-edit"></i>';
            viewModeButton.title = 'Edit Mode';
            renderPreview();
        } else {
            noteContent.classList.remove('hidden');
            preview.classList.remove('active');
            viewModeButton.innerHTML = '<i class="fas fa-eye"></i>';
            viewModeButton.title = 'Preview Mode';
        }
    }

    // Render markdown preview
    function renderPreview() {
        if (!isPreviewMode) return;
        
        // Simple markdown rendering using marked.js
        const markdown = noteContent.value;
        preview.innerHTML = marked.parse(markdown);
        
        // Add syntax highlighting to code blocks
        document.querySelectorAll('pre code').forEach((block) => {
            hljs.highlightBlock(block);
        });
    }

    // Toggle between light and dark theme
    function toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        updateThemeIcon(newTheme);
    }

    // Update theme toggle icon
    function updateThemeIcon(theme) {
        const icon = themeToggle.querySelector('i');
        if (theme === 'dark') {
            icon.classList.remove('fa-moon');
            icon.classList.add('fa-sun');
        } else {
            icon.classList.remove('fa-sun');
            icon.classList.add('fa-moon');
        }
    }

    // Show status message
    function showStatus(message, type = 'info') {
        statusMessageEl.textContent = message;
        statusMessageEl.className = 'status-message';
        statusMessageEl.classList.add('show');
        
        if (type === 'success') {
            statusMessageEl.style.color = 'var(--success)';
        } else if (type === 'error') {
            statusMessageEl.style.color = 'var(--danger)';
        } else {
            statusMessageEl.style.color = 'var(--text-light)';
        }
        
        setTimeout(() => {
            statusMessageEl.classList.remove('show');
        }, 3000);
    }

    // Handle search
    function handleSearch() {
        const searchTerm = searchInput.value.toLowerCase();
        const notes = getNotes();
        
        if (!searchTerm) {
            renderNoteList(notes);
            return;
        }
        
        const filteredNotes = notes.filter(note => 
            note.title.toLowerCase().includes(searchTerm) || 
            note.content.toLowerCase().includes(searchTerm)
        );
        
        renderNoteList(filteredNotes);
    }

    // Load all notes from local storage
    function loadNotes() {
        const notes = getNotes();
        renderNoteList(notes);
        updateNoteCount(notes.length);
        
        // If there are notes, load the first one
        if (notes.length > 0 && !currentNoteId) {
            loadNote(notes[0].id);
        } else if (notes.length === 0) {
            // If no notes, create a default one
            createNewNote();
        }
        
        // Update last saved time
        if (notes.length > 0) {
            const lastNote = notes[0];
            lastSavedEl.textContent = `Last saved: ${formatDate(lastNote.updatedAt)}`;
        } else {
            lastSavedEl.textContent = 'Not saved yet';
        }
    }

    // Format date
    function formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleString();
    }

    // Update note count
    function updateNoteCount(count) {
        noteCountEl.textContent = `${count} ${count === 1 ? 'note' : 'notes'}`;
    }

    // Get all notes from local storage
    function getNotes() {
        const notes = localStorage.getItem('notes');
        return notes ? JSON.parse(notes) : [];
    }

    // Save notes to local storage
    function saveNotes(notes) {
        localStorage.setItem('notes', JSON.stringify(notes));
        lastSavedEl.textContent = `Last saved: ${formatDate(new Date())}`;
        showStatus('Note saved', 'success');
    }

    // Render the list of notes in the sidebar
    function renderNoteList(notes) {
        noteList.innerHTML = '';
        
        if (notes.length === 0) {
            const emptyMessage = document.createElement('div');
            emptyMessage.className = 'empty-message';
            emptyMessage.textContent = 'No notes found';
            noteList.appendChild(emptyMessage);
            return;
        }
        
        notes.forEach(note => {
            const noteElement = document.createElement('div');
            noteElement.className = `note-item ${note.id === currentNoteId ? 'active' : ''}`;
            
            // Format the date
            const date = new Date(note.updatedAt);
            const formattedDate = date.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
            
            // Get a preview of the content (first line or first 50 chars)
            const contentPreview = note.content.split('\n')[0].substring(0, 50);
            
            noteElement.innerHTML = `
                <h3>${note.title || 'Untitled Note'}</h3>
                <p>${contentPreview}${note.content.length > 50 ? '...' : ''}</p>
                <small>${formattedDate}</small>
            `;
            
            noteElement.addEventListener('click', () => loadNote(note.id));
            noteList.appendChild(noteElement);
        });
    }

    // Create a new note
    function createNewNote() {
        const newNote = {
            id: Date.now().toString(),
            title: 'Untitled Note',
            content: '',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        const notes = getNotes();
        notes.unshift(newNote);
        saveNotes(notes);
        
        currentNoteId = newNote.id;
        noteTitle.value = newNote.title;
        noteContent.value = newNote.content;
        
        renderNoteList(notes);
        updateNoteCount(notes.length);
        noteTitle.focus();
        showStatus('New note created', 'success');
    }

    // Load a specific note
    function loadNote(noteId) {
        const notes = getNotes();
        const note = notes.find(n => n.id === noteId);
        
        if (note) {
            currentNoteId = note.id;
            noteTitle.value = note.title;
            noteContent.value = note.content;
            
            // Update active state in the list
            renderNoteList(notes);
            updateWordCount();
            renderPreview();
            
            // Scroll to the top of the editor
            noteContent.scrollTop = 0;
        }
    }

    // Save the current note
    function saveNote() {
        if (!currentNoteId) return;
        
        const notes = getNotes();
        const noteIndex = notes.findIndex(n => n.id === currentNoteId);
        
        if (noteIndex !== -1) {
            const title = noteTitle.value.trim() || 'Untitled Note';
            const content = noteContent.value;
            
            notes[noteIndex] = {
                ...notes[noteIndex],
                title: title,
                content: content,
                updatedAt: new Date().toISOString()
            };
            
            // Move the updated note to the top
            if (noteIndex > 0) {
                const updatedNote = notes.splice(noteIndex, 1)[0];
                notes.unshift(updatedNote);
                currentNoteId = updatedNote.id;
            }
            
            saveNotes(notes);
            renderNoteList(notes);
            showStatus('Note saved', 'success');
        }
    }

    // Delete the current note
    function deleteCurrentNote() {
        if (!currentNoteId) return;
        
        if (!confirm('Are you sure you want to delete this note?')) {
            return;
        }
        
        const notes = getNotes();
        const filteredNotes = notes.filter(note => note.id !== currentNoteId);
        
        saveNotes(filteredNotes);
        
        if (filteredNotes.length > 0) {
            currentNoteId = filteredNotes[0].id;
            loadNote(currentNoteId);
        } else {
            createNewNote();
        }
        
        updateNoteCount(filteredNotes.length);
        showStatus('Note deleted', 'error');
    }

    // Initialize the application
    init();
});
