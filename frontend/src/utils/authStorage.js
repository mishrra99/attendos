// Auth Storage Utility — Enforces Security Auto-Logout on Tab/Browser Close
// Uses sessionStorage + localStorage sync so all components get valid tokens seamlessly while ensuring tab-close session termination.

export const authStorage = {
  getItem: (key) => {
    try {
      const sessVal = sessionStorage.getItem(key);
      if (sessVal !== null && sessVal !== undefined && sessVal !== 'null' && sessVal !== 'undefined') {
        return sessVal;
      }
      const localVal = localStorage.getItem(key);
      if (localVal !== null && localVal !== undefined && localVal !== 'null' && localVal !== 'undefined') {
        // Sync to sessionStorage if found in localStorage
        sessionStorage.setItem(key, localVal);
        return localVal;
      }
    } catch (e) {}
    return null;
  },

  setItem: (key, value) => {
    try {
      if (value !== undefined && value !== null) {
        sessionStorage.setItem(key, value);
        localStorage.setItem(key, value);
      }
    } catch (e) {}
  },

  removeItem: (key) => {
    try {
      sessionStorage.removeItem(key);
      localStorage.removeItem(key);
    } catch (e) {}
  },

  clear: () => {
    try {
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('user');
      sessionStorage.removeItem('ams_token');
      sessionStorage.removeItem('ams_user');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('ams_token');
      localStorage.removeItem('ams_user');
      sessionStorage.clear();
      localStorage.clear();
    } catch (e) {}
  }
};

// Global tab/window closing listener for Auto-Logout security
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', (e) => {
    // If navigating to another page within the app, keep session intact.
    // If tab is closing (persisted is false), clear localStorage so reopening requires login.
    if (!e.persisted) {
      try {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('ams_token');
        localStorage.removeItem('ams_user');
      } catch (err) {}
    }
  });
}

export default authStorage;
