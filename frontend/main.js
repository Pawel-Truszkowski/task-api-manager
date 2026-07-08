const API = '';

const loginForm = document.querySelector('.login__form');

if (loginForm) {
    loginForm.addEventListener('submit', login);
}

async function login(e) {
    e.preventDefault();
    const username = e.target.elements.username?.value?.trim();
    const password = e.target.elements.password?.value;

    if (!username || !password) {
        alert('No user name or password!');
        return;
    }

    const credentials = { username, password };

    try {
        const response = await fetch(`${API}/api/token/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(credentials)
        });

        if (!response.ok) {
            const err = await response.json().catch(() => ({ detail: response.statusText }));
            console.warn('Log-in error:', err);
            alert("Bad username or password!");
            return;
        }

        const data = await response.json();
        localStorage.setItem('access_token', data.access);
        localStorage.setItem('refresh_token', data.refresh);
        console.log('Logged in, tokens saved!');
        showTasksSection();
        fetchTasks();
    } catch (error) {
        console.error('Network error:', error);
    }
}

async function refreshToken() {
    try {
        const refreshToken = localStorage.getItem('refresh_token');
        if (!refreshToken) {
            console.warn('Lack of refresh token');
            return null;
        }
        const response = await fetch(`${API}/api/token/refresh/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refresh: refreshToken })
        });
        if (!response.ok) {
            console.warn('Failed to refresh token');
            return null;
        }
        const data = await response.json();
        localStorage.setItem('access_token', data.access);
        console.log('Token refreshed!');
        return data.access;
    } catch (error) {
        console.error("Error while refreshing the token: ", error);
        return null;
    }
}


async function authFetch(url, options = {}) {
    let access = localStorage.getItem('access_token');
    options.headers = {
        ...(options.headers || {}),
        'Content-Type': 'application/json',
        Authorization: `Bearer ${access}`,
    };
    let response = await fetch(url, options);
    if (response.status === 401) {
        access = await refreshToken();
        if (!access) {
            // Wyloguj użytkownika, usuń tokeny i odśwież stronę lub pokaż formularz logowania
            localStorage.removeItem('access_token');
            localStorage.removeItem('refresh_token');
            alert('Session expired. Please Log-in again.');
            window.location.reload();
            return;
        }
        options.headers.Authorization = `Bearer ${access}`;
        response = await fetch(url, options);
    }
    return response;
}

async function fetchTasks() {
    try {
        const response = await authFetch(`${API}/api/tasks/`);
        if (!response.ok) {
            console.warn('Error downloading tasks.');
            return;
        }
        const tasks = await response.json();
        console.log('Tasks:', tasks);
        renderTasks(tasks);
    } catch (error) {
        console.error('Network error:', error);
    }
}

function renderTasks(tasks) {
    const list = document.querySelector('.tasks-list');
    if (!list) return;
    list.innerHTML = '';

    if (tasks.length === 0) {
        list.innerHTML = '<p> No Tasks!</p>';
        return;
    }

    tasks.forEach(task => {
        const card = document.createElement('div');
        card.className = 'task-card';

        const title = document.createElement('p');
        title.className = 'task-title';
        title.textContent = task.title;

        const status = document.createElement('span');
        status.className = `task-status ${task.is_done ? 'status-done' : 'status-pending'}`;
        status.textContent = task.is_done ? 'Done' : 'Pending';

        const actions = document.createElement('div');
        actions.className = 'task-actions';

        const toggleBtn = document.createElement('button');
        toggleBtn.className = 'btn-toggle';
        toggleBtn.textContent = task.is_done ? 'Undo' : 'Done';
        toggleBtn.onclick = () => toggleTaskStatus(task.id, !task.is_done);

        const editBtn = document.createElement('button');
        editBtn.className = 'btn-edit';
        editBtn.textContent = 'Edit';
        editBtn.onclick = () => editTask(task.id, task.title);

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'btn-delete';
        deleteBtn.textContent = 'Delete';
        deleteBtn.onclick = () => deleteTask(task.id);

        actions.appendChild(toggleBtn);
        actions.appendChild(editBtn);
        actions.appendChild(deleteBtn);

        card.appendChild(title);
        card.appendChild(status);
        card.appendChild(actions);
        list.appendChild(card);
    });
}

function logout() {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    hideTasksSection();
    window.location.reload();
}

async function addTask() {
    const input = document.querySelector('#taskInput');
    const title = input?.value?.trim();

    if (!title) {
        alert('Please enter a task title');
        return;
    }

    try {
        const response = await authFetch(`${API}/api/tasks/`, {
            method: 'POST',
            body: JSON.stringify({ title, is_done: false })
        });

        if (!response.ok) {
            console.warn('Error adding task');
            return;
        }

        input.value = '';
        fetchTasks();
        console.log('Task added successfully');
    } catch (error) {
        console.error('Error adding task:', error);
    }
}

async function toggleTaskStatus(taskId, isDone) {
    try {
        const response = await authFetch(`${API}/api/tasks/${taskId}/`, {
            method: 'PATCH',
            body: JSON.stringify({ is_done: isDone })
        });

        if (!response.ok) {
            console.warn('Error updating task status');
            return;
        }

        fetchTasks();
        console.log('Task status updated');
    } catch (error) {
        console.error('Error updating task:', error);
    }
}

async function editTask(taskId, currentTitle) {
    const newTitle = prompt('Edit task title:', currentTitle);

    if (newTitle === null || !newTitle.trim()) {
        return;
    }

    try {
        const response = await authFetch(`${API}/api/tasks/${taskId}/`, {
            method: 'PATCH',
            body: JSON.stringify({ title: newTitle.trim() })
        });

        if (!response.ok) {
            console.warn('Error updating task');
            return;
        }

        fetchTasks();
        console.log('Task updated successfully');
    } catch (error) {
        console.error('Error updating task:', error);
    }
}

async function deleteTask(taskId) {
    if (!confirm('Are you sure you want to delete this task?')) {
        return;
    }

    try {
        const response = await authFetch(`${API}/api/tasks/${taskId}/`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            console.warn('Error deleting task');
            return;
        }

        fetchTasks();
        console.log('Task deleted successfully');
    } catch (error) {
        console.error('Error deleting task:', error);
    }
}


function showTasksSection() {
    document.querySelector('.form-section').style.display = 'none';
    document.querySelector('.tasks-section').style.display = 'block';
}

function hideTasksSection() {
    document.querySelector('.form-section').style.display = 'block';
    document.querySelector('.tasks-section').style.display = 'none';
}

window.addEventListener('load', () => {
    const token = localStorage.getItem('access_token');
    if (token) {
        showTasksSection();
        fetchTasks();
    }
    // fetch app info for all users (public)
    fetchAppInfo();
});

async function fetchAppInfo() {
    try {
        const response = await fetch(`${API}/api/info/`);
        if (!response.ok) {
            // If endpoint requires auth or is unavailable, show defaults
            if (response.status === 401) {
                console.warn('App info requires auth — showing defaults');
                displayAppInfo();
                return;
            }
            console.warn('Could not fetch app info');
            return;
        }
        const data = await response.json();
        displayAppInfo(data);
    } catch (error) {
        console.error('Error fetching app info:', error);
        displayAppInfo();
    }
}

function displayAppInfo(info = {}) {
    const appInfoDiv = document.querySelector('#appInfo');
    if (!appInfoDiv) return;
    
    const version = info.version || '1.0.0';
    const author = info.author || 'Paweł Truszkowski';
    appInfoDiv.innerHTML = `<span>Wersja aplikacji: ${version}</span> | <span>Autor: ${author}</span>`;
}
