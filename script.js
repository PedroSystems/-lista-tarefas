/**
 * TO-DO LIST PROFISSIONAL - JavaScript Completo
 * Recursos: CRUD, Categorias, Prioridades, Filtros, Drag & Drop, Tema
 */

class TodoList {
    constructor() {
        this.tasks = [];
        this.currentFilter = 'all';
        this.currentCategory = 'all';
        this.currentPriority = 'all';
        this.searchQuery = '';
        this.sortBy = 'date';
        this.editingId = null;
        this.deleteId = null;
        this.draggedElement = null;

        // DOM Elements
        this.tasksList = document.getElementById('tasksList');
        this.taskForm = document.getElementById('taskForm');
        this.modal = document.getElementById('taskModal');
        this.confirmModal = document.getElementById('confirmModal');
        this.searchInput = document.getElementById('searchInput');

        this.init();
    }

    // ============================================
    // INICIALIZAÇÃO
    // ============================================
    init() {
        this.loadState();
        this.renderAll();
        this.setupEventListeners();
        this.setupDragAndDrop();
        this.updateSidebarCounts();
        console.log('✅ To-Do List inicializado!');
    }

    // ============================================
    // CRUD OPERAÇÕES
    // ============================================
    addTask(taskData) {
        const task = {
            id: Date.now().toString(),
            title: taskData.title,
            description: taskData.description || '',
            category: taskData.category || 'pessoal',
            priority: taskData.priority || 'media',
            dueDate: taskData.dueDate || null,
            completed: false,
            createdAt: new Date().toISOString(),
            order: this.tasks.length
        };

        this.tasks.push(task);
        this.saveState();
        this.renderAll();
        this.updateSidebarCounts();
        this.showFeedback('✅ Tarefa criada com sucesso!');
    }

    editTask(id, taskData) {
        const index = this.tasks.findIndex(t => t.id === id);
        if (index === -1) return;

        this.tasks[index] = {
            ...this.tasks[index],
            title: taskData.title,
            description: taskData.description || '',
            category: taskData.category || 'pessoal',
            priority: taskData.priority || 'media',
            dueDate: taskData.dueDate || null
        };

        this.saveState();
        this.renderAll();
        this.updateSidebarCounts();
        this.showFeedback('✅ Tarefa atualizada!');
    }

    deleteTask(id) {
        this.tasks = this.tasks.filter(t => t.id !== id);
        this.saveState();
        this.renderAll();
        this.updateSidebarCounts();
        this.showFeedback('🗑️ Tarefa excluída');
    }

    toggleTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (!task) return;

        task.completed = !task.completed;
        this.saveState();
        this.renderAll();
        this.updateSidebarCounts();
        
        if (task.completed) {
            this.showFeedback('🎉 Tarefa concluída!');
        }
    }

    // ============================================
    // RENDERIZAÇÃO
    // ============================================
    renderAll() {
        this.renderTasks();
        this.updateProgress();
        this.updateCounts();
    }

    renderTasks() {
        const filteredTasks = this.getFilteredTasks();
        const sortedTasks = this.sortTasks(filteredTasks);

        if (sortedTasks.length === 0) {
            this.tasksList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-tasks"></i>
                    <h3>Nenhuma tarefa encontrada</h3>
                    <p>${this.searchQuery ? 'Tente ajustar sua pesquisa' : 'Clique em "Nova Tarefa" para começar'}</p>
                </div>
            `;
            return;
        }

        this.tasksList.innerHTML = sortedTasks.map(task => this.createTaskHTML(task)).join('');
    }

    createTaskHTML(task) {
        const priorityClass = task.priority;
        const categoryEmojis = {
            trabalho: '💼',
            pessoal: '👤',
            estudo: '📚',
            saude: '💪',
            outros: '📌'
        };

        const dueDate = task.dueDate ? new Date(task.dueDate) : null;
        const dateStr = dueDate ? dueDate.toLocaleDateString('pt-BR') : 'Sem data';
        const isOverdue = dueDate && dueDate < new Date() && !task.completed;

        return `
            <div class="task-item ${task.completed ? 'completed' : ''}" draggable="true" data-id="${task.id}">
                <div class="drag-handle">
                    <i class="fas fa-grip-lines"></i>
                </div>
                
                <button class="task-checkbox ${task.completed ? 'checked' : ''}" 
                        onclick="todo.toggleTask('${task.id}')">
                    ${task.completed ? '<i class="fas fa-check"></i>' : ''}
                </button>
                
                <div class="task-content">
                    <div class="task-title">${this.escapeHtml(task.title)}</div>
                    ${task.description ? `<div class="task-description">${this.escapeHtml(task.description)}</div>` : ''}
                    <div class="task-meta">
                        <span class="tag tag-category">
                            ${categoryEmojis[task.category] || '📌'} ${task.category}
                        </span>
                        <span class="tag tag-priority ${priorityClass}">
                            ${this.getPriorityLabel(task.priority)}
                        </span>
                        <span class="tag-date">
                            <i class="far fa-calendar-alt"></i> ${dateStr}
                            ${isOverdue ? ' ⚠️ Atrasada' : ''}
                        </span>
                    </div>
                </div>
                
                <div class="task-actions">
                    <button class="edit-btn" onclick="todo.openEditModal('${task.id}')">
                        <i class="fas fa-pen"></i>
                    </button>
                    <button class="delete-btn" onclick="todo.openConfirmModal('${task.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }

    // ============================================
    // FILTROS E ORDENAÇÃO
    // ============================================
    getFilteredTasks() {
        let tasks = [...this.tasks];

        // Filtro de status
        if (this.currentFilter === 'pending') {
            tasks = tasks.filter(t => !t.completed);
        } else if (this.currentFilter === 'completed') {
            tasks = tasks.filter(t => t.completed);
        } else if (this.currentFilter === 'high') {
            tasks = tasks.filter(t => t.priority === 'alta' && !t.completed);
        }

        // Filtro de categoria
        if (this.currentCategory !== 'all') {
            tasks = tasks.filter(t => t.category === this.currentCategory);
        }

        // Filtro de prioridade
        if (this.currentPriority !== 'all') {
            tasks = tasks.filter(t => t.priority === this.currentPriority);
        }

        // Pesquisa
        if (this.searchQuery.trim()) {
            const query = this.searchQuery.toLowerCase().trim();
            tasks = tasks.filter(t => 
                t.title.toLowerCase().includes(query) ||
                t.description.toLowerCase().includes(query)
            );
        }

        return tasks;
    }

    sortTasks(tasks) {
        if (this.sortBy === 'date') {
            return tasks.sort((a, b) => {
                const dateA = a.dueDate ? new Date(a.dueDate) : new Date(9999, 11, 31);
                const dateB = b.dueDate ? new Date(b.dueDate) : new Date(9999, 11, 31);
                return dateA - dateB;
            });
        } else if (this.sortBy === 'priority') {
            const priorityOrder = { alta: 0, media: 1, baixa: 2 };
            return tasks.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
        }
        return tasks;
    }

    // ============================================
    // ATUALIZAÇÕES DE UI
    // ============================================
    updateProgress() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(t => t.completed).length;
        const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

        document.getElementById('progressFill').style.width = `${percent}%`;
        document.getElementById('progressText').textContent = `${percent}%`;
    }

    updateCounts() {
        const total = this.tasks.length;
        const pending = this.tasks.filter(t => !t.completed).length;
        const completed = this.tasks.filter(t => t.completed).length;
        const high = this.tasks.filter(t => t.priority === 'alta' && !t.completed).length;

        document.getElementById('tasksCount').textContent = `${total} tarefas`;
        document.getElementById('allCount').textContent = total;
        document.getElementById('pendingCount').textContent = pending;
        document.getElementById('completedCount').textContent = completed;
        document.getElementById('highCount').textContent = high;
    }

    updateSidebarCounts() {
        // Já atualizado em updateCounts
        this.updateCounts();
    }

    // ============================================
    // EVENT LISTENERS
    // ============================================
    setupEventListeners() {
        // Formulário de tarefa
        this.taskForm.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleFormSubmit();
        });

        // Modal
        document.getElementById('addTaskBtn').addEventListener('click', () => {
            this.openAddModal();
        });

        document.getElementById('closeModal').addEventListener('click', () => {
            this.closeModal();
        });

        document.getElementById('cancelModal').addEventListener('click', () => {
            this.closeModal();
        });

        // Confirm Modal
        document.getElementById('closeConfirmModal').addEventListener('click', () => {
            this.closeConfirmModal();
        });

        document.getElementById('cancelConfirm').addEventListener('click', () => {
            this.closeConfirmModal();
        });

        document.getElementById('confirmDelete').addEventListener('click', () => {
            if (this.deleteId) {
                this.deleteTask(this.deleteId);
                this.deleteId = null;
                this.closeConfirmModal();
            }
        });

        // Filtros
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.currentFilter = btn.dataset.filter;
                this.updatePageTitle();
                this.renderAll();
            });
        });

        // Filtros de categoria e prioridade
        document.getElementById('categoryFilter').addEventListener('change', (e) => {
            this.currentCategory = e.target.value;
            this.renderAll();
        });

        document.getElementById('priorityFilter').addEventListener('change', (e) => {
            this.currentPriority = e.target.value;
            this.renderAll();
        });

        // Pesquisa
        this.searchInput.addEventListener('input', (e) => {
            this.searchQuery = e.target.value;
            this.renderAll();
        });

        // Ordenação
        document.getElementById('sortDate').addEventListener('click', () => {
            this.sortBy = 'date';
            document.querySelectorAll('.sort-btn').forEach(b => b.classList.remove('active'));
            document.getElementById('sortDate').classList.add('active');
            this.renderAll();
        });

        document.getElementById('sortPriority').addEventListener('click', () => {
            this.sortBy = 'priority';
            document.querySelectorAll('.sort-btn').forEach(b => b.classList.remove('active'));
            document.getElementById('sortPriority').classList.add('active');
            this.renderAll();
        });

        // Tema
        document.getElementById('themeToggle').addEventListener('click', () => {
            this.toggleTheme();
        });

        // Sidebar toggle (mobile)
        document.getElementById('toggleSidebar').addEventListener('click', () => {
            document.getElementById('sidebar').classList.toggle('open');
        });

        // Fechar sidebar ao clicar fora (mobile)
        document.addEventListener('click', (e) => {
            const sidebar = document.getElementById('sidebar');
            const toggle = document.getElementById('toggleSidebar');
            if (window.innerWidth <= 768 && sidebar.classList.contains('open')) {
                if (!sidebar.contains(e.target) && !toggle.contains(e.target)) {
                    sidebar.classList.remove('open');
                }
            }
        });

        // Fechar modais com ESC
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeModal();
                this.closeConfirmModal();
            }
        });

        // Clique fora do modal para fechar
        this.modal.addEventListener('click', (e) => {
            if (e.target === this.modal) this.closeModal();
        });

        this.confirmModal.addEventListener('click', (e) => {
            if (e.target === this.confirmModal) this.closeConfirmModal();
        });
    }

    // ============================================
    // DRAG AND DROP
    // ============================================
    setupDragAndDrop() {
        let dragStartId = null;

        document.addEventListener('dragstart', (e) => {
            const item = e.target.closest('.task-item');
            if (!item) return;

            dragStartId = item.dataset.id;
            item.classList.add('dragging');
            this.draggedElement = item;
        });

        document.addEventListener('dragend', (e) => {
            const item = e.target.closest('.task-item');
            if (item) {
                item.classList.remove('dragging');
            }
        });

        document.addEventListener('dragover', (e) => {
            e.preventDefault();
            const item = e.target.closest('.task-item');
            if (!item || item.dataset.id === dragStartId) return;

            const rect = item.getBoundingClientRect();
            const y = e.clientY - rect.top;
            const mid = rect.height / 2;

            if (y > mid) {
                item.parentNode.insertBefore(this.draggedElement, item.nextSibling);
            } else {
                item.parentNode.insertBefore(this.draggedElement, item);
            }
        });

        document.addEventListener('drop', (e) => {
            e.preventDefault();
            if (this.draggedElement) {
                this.reorderTasks();
                this.draggedElement = null;
            }
        });
    }

    reorderTasks() {
        const items = this.tasksList.querySelectorAll('.task-item');
        const newOrder = [];
        items.forEach(item => {
            const id = item.dataset.id;
            const task = this.tasks.find(t => t.id === id);
            if (task) newOrder.push(task);
        });

        this.tasks = newOrder;
        this.saveState();
    }

    // ============================================
    // MODAL FUNCTIONS
    // ============================================
    openAddModal() {
        this.editingId = null;
        document.getElementById('modalTitle').textContent = 'Nova Tarefa';
        document.getElementById('taskForm').reset();
        document.getElementById('taskDueDate').value = '';
        this.modal.classList.add('active');
        document.getElementById('taskTitle').focus();
    }

    openEditModal(id) {
        const task = this.tasks.find(t => t.id === id);
        if (!task) return;

        this.editingId = id;
        document.getElementById('modalTitle').textContent = 'Editar Tarefa';
        document.getElementById('taskTitle').value = task.title;
        document.getElementById('taskDescription').value = task.description || '';
        document.getElementById('taskCategory').value = task.category;
        document.getElementById('taskPriority').value = task.priority;
        document.getElementById('taskDueDate').value = task.dueDate || '';
        this.modal.classList.add('active');
        document.getElementById('taskTitle').focus();
    }

    closeModal() {
        this.modal.classList.remove('active');
        this.editingId = null;
        this.taskForm.reset();
    }

    openConfirmModal(id) {
        this.deleteId = id;
        this.confirmModal.classList.add('active');
    }

    closeConfirmModal() {
        this.confirmModal.classList.remove('active');
        this.deleteId = null;
    }

    handleFormSubmit() {
        const title = document.getElementById('taskTitle').value.trim();
        if (!title) {
            this.showFeedback('⚠️ Digite um título para a tarefa');
            return;
        }

        const taskData = {
            title: title,
            description: document.getElementById('taskDescription').value.trim(),
            category: document.getElementById('taskCategory').value,
            priority: document.getElementById('taskPriority').value,
            dueDate: document.getElementById('taskDueDate').value || null
        };

        if (this.editingId) {
            this.editTask(this.editingId, taskData);
        } else {
            this.addTask(taskData);
        }

        this.closeModal();
    }

    // ============================================
    // TEMA
    // ============================================
    toggleTheme() {
        const current = document.documentElement.getAttribute('data-theme');
        const newTheme = current === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('todoTheme', newTheme);

        const icon = document.querySelector('#themeToggle i');
        const text = document.querySelector('#themeToggle span');
        if (newTheme === 'light') {
            icon.className = 'fas fa-sun';
            text.textContent = 'Modo Claro';
        } else {
            icon.className = 'fas fa-moon';
            text.textContent = 'Modo Escuro';
        }

        this.showFeedback(`🌓 Tema ${newTheme === 'light' ? 'claro' : 'escuro'}`);
    }

    loadTheme() {
        const saved = localStorage.getItem('todoTheme') || 'dark';
        document.documentElement.setAttribute('data-theme', saved);

        const icon = document.querySelector('#themeToggle i');
        const text = document.querySelector('#themeToggle span');
        if (saved === 'light') {
            icon.className = 'fas fa-sun';
            text.textContent = 'Modo Claro';
        } else {
            icon.className = 'fas fa-moon';
            text.textContent = 'Modo Escuro';
        }
    }

    // ============================================
    // UTILITÁRIOS
    // ============================================
    updatePageTitle() {
        const titles = {
            all: 'Todas as Tarefas',
            pending: 'Tarefas Pendentes',
            completed: 'Tarefas Concluídas',
            high: 'Alta Prioridade'
        };
        document.getElementById('pageTitle').textContent = titles[this.currentFilter] || 'Todas as Tarefas';
    }

    getPriorityLabel(priority) {
        const labels = {
            alta: '🔴 Alta',
            media: '🟡 Média',
            baixa: '🟢 Baixa'
        };
        return labels[priority] || priority;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showFeedback(message) {
        const old = document.querySelector('.feedback-toast');
        if (old) old.remove();

        const toast = document.createElement('div');
        toast.className = 'feedback-toast';
        toast.textContent = message;
        toast.style.cssText = `
            position: fixed;
            bottom: 30px;
            right: 30px;
            background: var(--bg-card);
            color: var(--text-primary);
            padding: 14px 24px;
            border-radius: var(--radius);
            border: 1px solid var(--border-color);
            box-shadow: var(--shadow);
            z-index: 9999;
            animation: slideIn 0.4s ease;
            font-size: 14px;
            max-width: 400px;
        `;
        document.body.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(-20px)';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    // ============================================
    // PERSISTÊNCIA (LocalStorage)
    // ============================================
    saveState() {
        try {
            const state = {
                tasks: this.tasks,
                theme: document.documentElement.getAttribute('data-theme')
            };
            localStorage.setItem('todoListState', JSON.stringify(state));
        } catch (e) {
            console.warn('Erro ao salvar estado:', e);
        }
    }

    loadState() {
        try {
            const saved = localStorage.getItem('todoListState');
            if (saved) {
                const state = JSON.parse(saved);
                this.tasks = state.tasks || [];
                this.loadTheme();
                return true;
            }
        } catch (e) {
            console.warn('Erro ao carregar estado:', e);
        }
        return false;
    }
}

// ============================================
// INICIALIZAÇÃO
// ============================================
let todo;

document.addEventListener('DOMContentLoaded', () => {
    todo = new TodoList();
    // Adicionar suporte para o botão de tema já está no construtor
});

// Tornar o todo global para acesso inline
window.todo = todo;