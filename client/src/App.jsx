import { useState, useEffect } from 'react';
import { FolderKanban, CreditCard, LogOut, Plus, ArrowRight } from 'lucide-react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('kg_token') || '');
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState('board');
  const [email, setEmail] = useState('suresh@apex.io');
  const [password, setPassword] = useState('Password123');
  const [error, setError] = useState('');

  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState('');
  const [tasks, setTasks] = useState([]);
  const [newProject, setNewProject] = useState('');
  const [newTask, setNewTask] = useState('');
  const [billing, setBilling] = useState(null);

  const authFetch = async (url, options = {}) => {
    const res = await fetch(`${API}${url}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  };

  useEffect(() => {
    if (!token) return;
    authFetch('/auth/me').then((d) => setUser(d.user)).catch(() => logout());
    loadProjects();
    loadBilling();
  }, [token]);

  useEffect(() => {
    if (token && selectedProject) loadTasks(selectedProject);
  }, [selectedProject, token]);

  const login = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch(`${API}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');
      localStorage.setItem('kg_token', data.accessToken);
      setToken(data.accessToken);
    } catch (err) {
      setError(err.message);
    }
  };

  const logout = () => {
    localStorage.removeItem('kg_token');
    setToken('');
    setUser(null);
  };

  const loadProjects = async () => {
    const d = await authFetch('/projects');
    setProjects(d.projects);
    if (d.projects.length && !selectedProject) setSelectedProject(d.projects[0]._id);
  };

  const loadTasks = async (projectId) => {
    const d = await authFetch(`/tasks?projectId=${projectId}`);
    setTasks(d.tasks);
  };

  const loadBilling = async () => {
    const d = await authFetch('/billing/overview');
    setBilling(d);
  };

  const createProject = async (e) => {
    e.preventDefault();
    if (!newProject.trim()) return;
    const d = await authFetch('/projects', { method: 'POST', body: JSON.stringify({ name: newProject }) });
    setNewProject('');
    await loadProjects();
    setSelectedProject(d.project._id);
  };

  const createTask = async (e) => {
    e.preventDefault();
    if (!newTask.trim() || !selectedProject) return;
    await authFetch('/tasks', {
      method: 'POST',
      body: JSON.stringify({ projectId: selectedProject, title: newTask, priority: 'HIGH' }),
    });
    setNewTask('');
    loadTasks(selectedProject);
  };

  const moveTask = async (id, status) => {
    await authFetch(`/tasks/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    loadTasks(selectedProject);
  };

  const generateInvoice = async () => {
    await authFetch('/billing/generate-invoice', { method: 'POST' });
    loadBilling();
  };

  if (!token) {
    return (
      <div className="auth-wrap">
        <form className="auth-card" onSubmit={login}>
          <span className="brand-badge">KaryaGrid</span>
          <h2 style={{ marginBottom: '0.25rem' }}>Workspace Sign In</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1rem' }}>
            Multi-tenant project & billing portal
          </p>
          {error && <p style={{ color: '#DC2626', marginBottom: '0.75rem', fontSize: '0.9rem' }}>{error}</p>}
          <label>Email</label>
          <input className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
          <label>Password</label>
          <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button className="btn-primary" type="submit">Sign In to KaryaGrid</button>
        </form>
      </div>
    );
  }

  const columns = ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'];

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div>
          <span className="brand-badge">KaryaGrid</span>
          <p style={{ fontSize: '0.85rem', color: '#94A3B8', marginBottom: '1.5rem' }}>
            {user?.name} ({user?.role})
          </p>
          <button className={`nav-btn ${tab === 'board' ? 'active' : ''}`} onClick={() => setTab('board')}>
            <FolderKanban size={18} /> Projects & Board
          </button>
          <button className={`nav-btn ${tab === 'billing' ? 'active' : ''}`} onClick={() => setTab('billing')}>
            <CreditCard size={18} /> Billing & Invoices
          </button>
        </div>
        <button className="nav-btn" onClick={logout}>
          <LogOut size={18} /> Sign Out
        </button>
      </aside>

      <main className="main">
        {tab === 'board' && (
          <>
            <div className="card" style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <form onSubmit={createProject} style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  className="input"
                  style={{ margin: 0, width: '210px' }}
                  placeholder="New project name..."
                  value={newProject}
                  onChange={(e) => setNewProject(e.target.value)}
                />
                <button className="btn-primary" style={{ width: 'auto', padding: '0 1rem' }} type="submit">
                  <Plus size={16} /> Add Project
                </button>
              </form>

              <select
                className="input"
                style={{ margin: 0, width: '220px' }}
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
              >
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>{p.name}</option>
                ))}
              </select>
            </div>

            {selectedProject && (
              <>
                <form onSubmit={createTask} style={{ display: 'flex', gap: '0.5rem', maxWidth: '480px' }}>
                  <input
                    className="input"
                    style={{ margin: 0 }}
                    placeholder="Add a task to this project..."
                    value={newTask}
                    onChange={(e) => setNewTask(e.target.value)}
                  />
                  <button className="btn-primary" style={{ width: 'auto', padding: '0 1.2rem' }} type="submit">
                    Add Task
                  </button>
                </form>

                <div className="kanban">
                  {columns.map((col, idx) => (
                    <div className="column" key={col}>
                      <h4 style={{ fontSize: '0.85rem', color: 'var(--slate-dark)' }}>{col.replace('_', ' ')}</h4>
                      {tasks.filter((t) => t.status === col).map((t) => (
                        <div className="task-card" key={t._id}>
                          <p style={{ fontWeight: 500, fontSize: '0.92rem' }}>{t.title}</p>
                          {idx < columns.length - 1 && (
                            <button
                              onClick={() => moveTask(t._id, columns[idx + 1])}
                              style={{
                                marginTop: '0.5rem',
                                background: 'none',
                                border: 'none',
                                color: 'var(--terracotta)',
                                fontSize: '0.8rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                              }}
                            >
                              Move to {columns[idx + 1].replace('_', ' ')} <ArrowRight size={14} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}

        {tab === 'billing' && billing && (
          <div className="card">
            <h3>Current Plan: {billing.subscription?.planId?.name}</h3>
            <p style={{ color: 'var(--text-muted)', margin: '0.5rem 0 1rem' }}>
              Active Seats: {billing.activeSeats} / {billing.subscription?.planId?.includedSeats} included
            </p>
            <button className="btn-primary" style={{ width: 'auto', padding: '0.6rem 1.2rem' }} onClick={generateInvoice}>
              Generate Monthly Invoice
            </button>

            <h4 style={{ marginTop: '1.5rem', marginBottom: '0.5rem' }}>Invoices (Integer Paise → INR)</h4>
            {billing.invoices.map((inv) => (
              <div key={inv._id} style={{ padding: '0.6rem 0', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between' }}>
                <span>{inv.number} — <strong>{inv.status}</strong></span>
                <span>₹{(inv.totalPaise / 100).toFixed(2)} (incl. 18% GST)</span>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}