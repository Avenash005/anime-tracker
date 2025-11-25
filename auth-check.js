// Shared auth utility
function getAuthToken() {
  return localStorage.getItem('mf_token');
}

function setAuthToken(token) {
  localStorage.setItem('mf_token', token);
}

function clearAuthToken() {
  localStorage.removeItem('mf_token');
}

function isAuthenticated() {
  return !!getAuthToken();
}

function redirectToLoginIfNeeded() {
  if (!isAuthenticated() && !globalThis.location.pathname.includes('auth.html')) {
    globalThis.location.href = '/frontend/auth.html';
  }
}

function logout() {
  clearAuthToken();
  globalThis.location.href = '/frontend/auth.html';
}

// Call on page load if needed
document.addEventListener('DOMContentLoaded', () => {
  // Don't redirect on auth page itself
  if (!globalThis.location.pathname.includes('auth.html')) {
    redirectToLoginIfNeeded();
  }
});
