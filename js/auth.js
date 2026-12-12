/* ==========================================================
   EventSchool - auth.js
   Simulated login with three roles from the task sheet:
   Admin, Coordinator and Volunteer.
   The logged in user's id is kept in localStorage.
   ========================================================== */

const Auth = (() => {
  const KEY = 'eventschool.session';
  let current = null;

  // what each role is allowed to do
  const RULES = {
    'manage-events': ['Admin', 'Coordinator'],
    'manage-schedule': ['Admin', 'Coordinator'],
    'manage-resources': ['Admin', 'Coordinator'],
    'manage-volunteers': ['Admin', 'Coordinator'],
    'view-budget': ['Admin', 'Coordinator'],
    'manage-budget': ['Admin', 'Coordinator'],
    'send-email': ['Admin', 'Coordinator'],
    'view-reports': ['Admin', 'Coordinator'],
    'manage-users': ['Admin'],
    'register': ['Admin', 'Coordinator', 'Volunteer'],
    'check-in': ['Admin', 'Coordinator', 'Volunteer'],
    'upload-photo': ['Admin', 'Coordinator', 'Volunteer']
  };

  return {
    user() {
      if (current) {
        // pick up name / role changes made by someone else
        current = Store.get('users', current.id) || current;
      }
      return current;
    },

    restore() {
      const id = LS.getItem(KEY);
      current = id ? Store.get('users', id) : null;
      return current;
    },

    can(action) {
      const u = this.user();
      return !!u && (RULES[action] || []).includes(u.role);
    },

    async login(email, password) {
      email = String(email).trim().toLowerCase();
      const u = Store.all('users').find(x => x.email.toLowerCase() === email);
      if (!u) throw new Error('No account with that email. Try one of the demo logins below.');
      if (u.password !== await hashPassword(password)) throw new Error('Wrong password, please try again.');
      current = u;
      LS.setItem(KEY, u.id);
      return u;
    },

    // new sign ups become Volunteers - an Admin can change the role later
    async register({ name, email, password, phone }) {
      email = String(email).trim().toLowerCase();
      if (!name || name.length < 3) throw new Error('Please enter your full name.');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('That email does not look right.');
      if (!password || password.length < 6) throw new Error('Password should be at least 6 characters.');
      if (Store.all('users').some(x => x.email.toLowerCase() === email)) throw new Error('This email is already registered. Please sign in.');
      const u = {
        id: newId('u'), name, email, phone: phone || '', role: 'Volunteer', title: 'Volunteer',
        password: await hashPassword(password), created_at: new Date().toISOString()
      };
      Store.put('users', u);
      current = u;
      LS.setItem(KEY, u.id);
      Store.log(`${name} joined EventSchool as a volunteer`, 'fa-user-plus');
      return u;
    },

    logout() {
      current = null;
      LS.removeItem(KEY);
    }
  };
})();
