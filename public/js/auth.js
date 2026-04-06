const token = localStorage.getItem('notesMakerToken');
const currentPath = window.location.pathname || window.location.href;
const isIndexPage = currentPath.endsWith('/index.html') || currentPath.endsWith('index.html') || currentPath === '/' || currentPath.endsWith('/');
const isSignupPage = currentPath.endsWith('/signup.html') || currentPath.endsWith('signup.html') || currentPath.endsWith('/signup');

if (isIndexPage && token) {
  window.location.href = 'dashboard.html';
}

if (isSignupPage && token) {
  window.location.href = 'dashboard.html';
}

const loginForm = document.getElementById('loginForm');
const signupForm = document.getElementById('signupForm');
const formMessage = document.getElementById('formMessage');

async function authenticate(url, payload) {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return await response.json();
  } catch (error) {
    return { message: 'Failed to connect to server.' };
  }
}

if (loginForm) {
  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    formMessage.textContent = '';

    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    const result = await authenticate('/api/auth/login', { email, password });
    if (result.token) {
      localStorage.setItem('notesMakerToken', result.token);
      window.location.href = 'dashboard.html';
    } else {
      formMessage.textContent = result.message || 'Login failed';
    }
  });
}

if (signupForm) {
  signupForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    formMessage.textContent = '';

    const name = document.getElementById('signupName').value.trim();
    const email = document.getElementById('signupEmail').value.trim();
    const password = document.getElementById('signupPassword').value;

    const result = await authenticate('/api/auth/signup', { name, email, password });
    if (result.token) {
      localStorage.setItem('notesMakerToken', result.token);
      window.location.href = 'dashboard.html';
    } else {
      formMessage.textContent = result.message || 'Signup failed';
    }
  });
}
