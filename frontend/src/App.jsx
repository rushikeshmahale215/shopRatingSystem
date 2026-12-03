import React, { useEffect, useState } from 'react';
import { Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom';
import {
  Star,
  Store as StoreIcon,
  Users,
  LogOut,
  Search,
  LockKeyhole,
  Plus,
  RefreshCw,
} from 'lucide-react';
import api from './api';

const Field = ({ label, ...props }) => (
  <label className="field">
    <span>{label}</span>
    <input {...props} />
  </label>
);


function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      const res = await api.post('/auth/login', form);
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    }
  }

  return (
    <main className="auth-wrap">
      <form className="auth-card" onSubmit={handleSubmit}>
        <div className="brand-mark">
          <Star />
        </div>
        <h1>Welcome back</h1>
        <p className="muted">Sign in to your RateSpace account</p>

        {error && <p className="error">{error}</p>}

        <Field
          label="Email"
          type="email"
          required
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
        <Field
          label="Password"
          type="password"
          required
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />

        <button className="primary full">Sign in</button>

        <p className="muted center">
          New here? <Link to="/signup">Create an account</Link>
        </p>
      </form>
    </main>
  );
}

function Signup() {
  const [form, setForm] = useState({ name: '', email: '', address: '', password: '' });
  const [message, setMessage] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      await api.post('/auth/signup', form);
      setMessage('Account created. You can now sign in.');
    } catch (err) {
      setMessage(err.response?.data?.message || 'Could not register');
    }
  }

  return (
    <main className="auth-wrap">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h1>Create account</h1>
        <p className="muted">Join the community and rate local stores.</p>

        {message && <p>{message}</p>}

        <Field
          label="Full name (20–60 characters)"
          required
          minLength={20}
          maxLength={60}
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        <Field
          label="Email"
          type="email"
          required
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
        <Field
          label="Address"
          maxLength={400}
          value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
        />
        <Field
          label="Password (8–16, uppercase + special character)"
          type="password"
          required
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />

        <button className="primary full">Create account</button>

        <p className="center">
          <Link to="/login">Back to sign in</Link>
        </p>
      </form>
    </main>
  );
}


function Shell({ children }) {
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  const navigate = useNavigate();

  function logout() {
    localStorage.clear();
    navigate('/login');
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark small">
            <Star />
          </span>{' '}
          RateSpace
        </div>

        <div className="side-label">WORKSPACE</div>
        <Link to="/" className="side-link">
          <StoreIcon size={18} /> Dashboard
        </Link>
        <Link to="/password" className="side-link">
          <LockKeyhole size={18} /> Change password
        </Link>

        <div className="side-bottom">
          <div className="avatar">{user?.name?.[0] || 'U'}</div>
          <div className="user-mini">
            <b>{user?.name || 'User'}</b>
            <small>{user?.role || 'USER'}</small>
          </div>
          <button className="icon-btn" onClick={logout} title="Log out">
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <span>Store ratings platform</span>
          <span className="role-pill">{user?.role}</span>
        </header>
        {children}
      </main>
    </div>
  );
}

function RatingStars({ value, onChange }) {
  return (
    <div className="stars">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          type="button"
          key={n}
          className={n <= value ? 'star active' : 'star'}
          onClick={() => onChange?.(n)}
          disabled={!onChange}
        >
          <Star size={18} fill={n <= value ? 'currentColor' : 'none'} />
        </button>
      ))}
    </div>
  );
}


function UserDashboard() {
  const [stores, setStores] = useState([]);
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');

  async function load() {
    try {
      const res = await api.get('/stores', { params: { search: query } });
      setStores(res.data);
    } catch (e) {
      setNotice(e.response?.data?.message || 'Unable to load stores');
    }
  }

  useEffect(() => {
    load();
  }, [query]);

  async function rate(id, value) {
    try {
      await api.post(`/stores/${id}/rating`, { value });
      setNotice('Your rating has been saved.');
      load();
    } catch (e) {
      setNotice(e.response?.data?.message || 'Could not save rating');
    }
  }

  return (
    <Shell>
      <section className="page-heading">
        <div>
          <p className="eyebrow">EXPLORE</p>
          <h1>Discover stores</h1>
          <p className="muted">Find a store and share your experience.</p>
        </div>
      </section>

      {notice && <p className="notice">{notice}</p>}

      <div className="toolbar">
        <div className="search-box">
          <Search size={18} />
          <input
            placeholder="Search by store name or address"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <button className="secondary" onClick={load}>
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      <div className="store-grid">
        {stores.map((store) => (
          <article className="store-card" key={store.id}>
            <div className="store-icon">
              <StoreIcon />
            </div>
            <h3>{store.name}</h3>
            <p className="muted address">{store.address}</p>

            <div className="rating-line">
              <RatingStars value={Math.round(store.averageRating || 0)} />
              <b>{Number(store.averageRating || 0).toFixed(1)}</b>
            </div>

            <div className="your-rating">
              <span>Your rating</span>
              <RatingStars
                value={store.myRating || 0}
                onChange={(v) => rate(store.id, v)}
              />
            </div>
          </article>
        ))}
      </div>

      {!stores.length && <div className="empty">No stores found. Try another search.</div>}
    </Shell>
  );
}



const EMPTY_USER_FORM = {
  name: '',
  email: '',
  address: '',
  password: '',
  role: 'USER',
};

const EMPTY_STORE_FORM = {
  name: '',
  email: '',
  address: '',
  ownerId: '',
};

function AdminDashboard() {
  const [stats, setStats] = useState({ users: 0, stores: 0, ratings: 0 });
  const [users, setUsers] = useState([]);
  const [stores, setStores] = useState([]);
  const [tab, setTab] = useState('users');
  const [query, setQuery] = useState('');
  const [userForm, setUserForm] = useState(EMPTY_USER_FORM);
  const [storeForm, setStoreForm] = useState(EMPTY_STORE_FORM);
  const [message, setMessage] = useState('');

  async function load() {
    try {
      const [statsRes, usersRes, storesRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/users', { params: { search: query } }),
        api.get('/admin/stores', { params: { search: query } }),
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data);
      setStores(storesRes.data);
    } catch (e) {
      setMessage(e.response?.data?.message || 'Unable to load admin data');
    }
  }

  useEffect(() => {
    load();
  }, [query]);

  async function createUser(e) {
    e.preventDefault();
    try {
      await api.post('/admin/users', userForm);
      setMessage('User created');
      setUserForm(EMPTY_USER_FORM);
      load();
    } catch (err) {
      setMessage(err.response?.data?.message || 'Could not create user');
    }
  }

  async function createStore(e) {
    e.preventDefault();
    try {
      await api.post('/admin/stores', storeForm);
      setMessage('Store created');
      setStoreForm(EMPTY_STORE_FORM);
      load();
    } catch (err) {
      setMessage(err.response?.data?.message || 'Could not create store');
    }
  }

  const showingList = ['users', 'stores'].includes(tab);
  const columns =
    tab === 'users'
      ? ['Name', 'Email', 'Address', 'Role']
      : ['Store', 'Email', 'Address', 'Owner', 'Rating'];
  const rows = tab === 'users' ? users : stores;

  return (
    <Shell>
      <section className="page-heading">
        <div>
          <p className="eyebrow">OVERVIEW</p>
          <h1>Administrator dashboard</h1>
          <p className="muted">Manage users, stores and platform activity.</p>
        </div>
      </section>

      {message && <p className="notice">{message}</p>}

      <div className="stat-grid">
        <Stat label="Total users" value={stats.users} icon={<Users />} />
        <Stat label="Total stores" value={stats.stores} icon={<StoreIcon />} />
        <Stat label="Ratings submitted" value={stats.ratings} icon={<Star />} />
      </div>

      <div className="tabs">
        <button className={tab === 'users' ? 'selected' : ''} onClick={() => setTab('users')}>
          Users
        </button>
        <button className={tab === 'stores' ? 'selected' : ''} onClick={() => setTab('stores')}>
          Stores
        </button>
        <button className={tab === 'addUser' ? 'selected' : ''} onClick={() => setTab('addUser')}>
          Add user
        </button>
        <button className={tab === 'addStore' ? 'selected' : ''} onClick={() => setTab('addStore')}>
          Add store
        </button>
      </div>

      {showingList && (
        <>
          <div className="toolbar">
            <div className="search-box">
              <Search size={18} />
              <input
                placeholder="Filter by name, email or address"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {columns.map((col) => (
                    <th key={col}>{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((item) => (
                  <tr key={item.id}>
                    {tab === 'users' ? (
                      <>
                        <td>{item.name}</td>
                        <td>{item.email}</td>
                        <td>{item.address}</td>
                        <td>
                          <span className="role-pill">{item.role}</span>
                        </td>
                      </>
                    ) : (
                      <>
                        <td>{item.name}</td>
                        <td>{item.email}</td>
                        <td>{item.address}</td>
                        <td>{item.owner?.name || 'Unassigned'}</td>
                        <td>{Number(item.rating || 0).toFixed(1)}</td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'addUser' && (
        <form className="form-panel" onSubmit={createUser}>
          <h2>Add platform user</h2>
          <div className="form-grid">
            <Field
              label="Name (20–60 characters)"
              required
              minLength={20}
              maxLength={60}
              value={userForm.name}
              onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
            />
            <Field
              label="Email"
              type="email"
              required
              value={userForm.email}
              onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
            />
            <Field
              label="Address"
              maxLength={400}
              value={userForm.address}
              onChange={(e) => setUserForm({ ...userForm, address: e.target.value })}
            />
            <Field
              label="Password"
              type="password"
              required
              value={userForm.password}
              onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
            />
            <label className="field">
              <span>Role</span>
              <select
                value={userForm.role}
                onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
              >
                <option value="USER">Normal user</option>
                <option value="ADMIN">Administrator</option>
                <option value="OWNER">Store owner</option>
              </select>
            </label>
          </div>
          <button className="primary">
            <Plus size={16} /> Create user
          </button>
        </form>
      )}

      {tab === 'addStore' && (
        <form className="form-panel" onSubmit={createStore}>
          <h2>Add store</h2>
          <div className="form-grid">
            <Field
              label="Store name"
              required
              value={storeForm.name}
              onChange={(e) => setStoreForm({ ...storeForm, name: e.target.value })}
            />
            <Field
              label="Store email"
              type="email"
              required
              value={storeForm.email}
              onChange={(e) => setStoreForm({ ...storeForm, email: e.target.value })}
            />
            <Field
              label="Address"
              required
              maxLength={400}
              value={storeForm.address}
              onChange={(e) => setStoreForm({ ...storeForm, address: e.target.value })}
            />
            <label className="field">
              <span>Owner user ID (optional)</span>
              <input
                value={storeForm.ownerId}
                onChange={(e) => setStoreForm({ ...storeForm, ownerId: e.target.value })}
              />
            </label>
          </div>
          <button className="primary">
            <Plus size={16} /> Create store
          </button>
        </form>
      )}
    </Shell>
  );
}

function Stat({ label, value, icon }) {
  return (
    <div className="stat-card">
      <div className="stat-icon">{icon}</div>
      <p>{label}</p>
      <strong>{value}</strong>
    </div>
  );
}



function OwnerDashboard() {
  const [data, setData] = useState([]);
  const [message, setMessage] = useState('');

  useEffect(() => {
    api
      .get('/stores/owner/summary')
      .then((res) => setData(res.data))
      .catch((e) =>
        setMessage(e.response?.data?.message || 'Unable to load owner dashboard')
      );
  }, []);

  return (
    <Shell>
      <section className="page-heading">
        <div>
          <p className="eyebrow">YOUR BUSINESS</p>
          <h1>Store performance</h1>
          <p className="muted">See how customers are rating your store.</p>
        </div>
      </section>

      {message && <p className="notice">{message}</p>}

      {data.map((store) => (
        <section className="owner-card" key={store.id}>
          <div className="owner-head">
            <div>
              <h2>{store.name}</h2>
              <p className="muted">{store.address}</p>
            </div>
            <div className="average">
              <strong>{store.averageRating.toFixed(1)}</strong>
              <RatingStars value={Math.round(store.averageRating)} />
              <small>Average rating</small>
            </div>
          </div>

          <h3>Customer ratings ({store.ratings.length})</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Email</th>
                  <th>Rating</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {store.ratings.map((r, i) => (
                  <tr key={i}>
                    <td>{r.user.name}</td>
                    <td>{r.user.email}</td>
                    <td>{r.value}/5</td>
                    <td>{new Date(r.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </Shell>
  );
}


function Password() {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '' });
  const [message, setMessage] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      const res = await api.patch('/auth/password', form);
      setMessage(res.data.message);
    } catch (err) {
      setMessage(err.response?.data?.message || 'Update failed');
    }
  }

  return (
    <Shell>
      <section className="page-heading">
        <div>
          <p className="eyebrow">ACCOUNT</p>
          <h1>Change password</h1>
          <p className="muted">Keep your account secure.</p>
        </div>
      </section>

      <form className="form-panel narrow" onSubmit={handleSubmit}>
        {message && <p>{message}</p>}

        <Field
          label="Current password"
          type="password"
          required
          value={form.currentPassword}
          onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
        />
        <Field
          label="New password (8–16, uppercase + special character)"
          type="password"
          required
          value={form.newPassword}
          onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
        />

        <button className="primary">Update password</button>
      </form>
    </Shell>
  );
}



function Home() {
  const user = JSON.parse(localStorage.getItem('user') || 'null');

  if (!user || !localStorage.getItem('token')) {
    return <Navigate to="/login" />;
  }

  if (user.role === 'ADMIN') return <AdminDashboard />;
  if (user.role === 'OWNER') return <OwnerDashboard />;
  return <UserDashboard />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/password" element={<Password />} />
      <Route path="/" element={<Home />} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}
