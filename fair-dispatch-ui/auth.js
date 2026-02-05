const API_BASE = 'http://localhost:3000';

document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('username').value.trim().toLowerCase(); // Normalize
    const password = document.getElementById('password').value;
    const errorEl = document.getElementById('error-msg');
    const btn = e.target.querySelector('button');

    errorEl.textContent = '';
    btn.textContent = 'Verifying...';
    btn.disabled = true;

    try {
        const response = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (data.success) {
            // Save Session (Simple localStorage for Demo)
            localStorage.setItem('user_role', data.role);
            localStorage.setItem('user_id', data.user.id);
            localStorage.setItem('user_name', data.user.name || data.user.username);

            // Redirect Logic
            if (data.role === 'admin') {
                window.location.href = 'index.html';
            } else if (data.role === 'driver') {
                window.location.href = 'driver.html';
            } else {
                errorEl.textContent = 'Unknown role type.';
            }
        } else {
            errorEl.textContent = data.message || 'Login failed.';
        }
    } catch (error) {
        console.error(error);
        errorEl.textContent = 'Server connection error.';
    } finally {
        btn.textContent = 'Login';
        btn.disabled = false;
    }
});
