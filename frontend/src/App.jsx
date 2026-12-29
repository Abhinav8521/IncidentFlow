import React, { useCallback, useEffect, useRef, useState } from 'react';
import { apiRequest, setUnauthorizedHandler } from './api/client.js';
import AuthView from './components/AuthView.jsx';
import CreateIncidentView from './components/CreateIncidentView.jsx';
import DashboardView from './components/DashboardView.jsx';
import { PlusIcon, RefreshIcon } from './components/Icons.jsx';
import IncidentDetailView from './components/IncidentDetailView.jsx';
import IncidentListView from './components/IncidentListView.jsx';
import Sidebar from './components/Sidebar.jsx';
import Toast from './components/Toast.jsx';

const EMPTY_STATS = {
  total: 0,
  critical: 0,
  unassigned: 0,
  overdue: 0,
  avgResolutionHours: null,
  status: [],
  priority: [],
  category: [],
};

const INITIAL_FILTERS = {
  status: '',
  priority: '',
  category: '',
  overdue: '',
  assigned: '',
  sort: 'newest',
};

function parseHash() {
  const hash = window.location.hash.replace(/^#/, '');
  if (hash.startsWith('incidents/')) {
    return { view: 'Details', incidentId: hash.slice('incidents/'.length) };
  }
  if (hash === 'incidents') return { view: 'Incidents', incidentId: null };
  if (hash === 'report') return { view: 'Report incident', incidentId: null };
  return { view: 'Dashboard', incidentId: null };
}

function setHash(view, incidentId = null) {
  if (view === 'Details' && incidentId) {
    window.location.hash = `incidents/${incidentId}`;
  } else if (view === 'Incidents') {
    window.location.hash = 'incidents';
  } else if (view === 'Report incident') {
    window.location.hash = 'report';
  } else {
    window.location.hash = 'dashboard';
  }
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [authNotice, setAuthNotice] = useState('');

  const [view, setView] = useState(() => parseHash().view);
  const [items, setItems] = useState([]);
  const [recentItems, setRecentItems] = useState([]);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [detail, setDetail] = useState(null);
  const [engineers, setEngineers] = useState([]);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, limit: 15, totalPages: 1 });

  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3500);
  }, []);

  const handleLogout = useCallback((notice = '') => {
    sessionStorage.removeItem('token');
    setUser(null);
    setDetail(null);
    setItems([]);
    setRecentItems([]);
    setStats(EMPTY_STATS);
    setError('');
    setView('Dashboard');
    setAuthNotice(notice);
    window.location.hash = '';
  }, []);

  useEffect(() => {
    setUnauthorizedHandler((message) => handleLogout(message));
    return () => setUnauthorizedHandler(null);
  }, [handleLogout]);

  // Restore session on initial page load.
  useEffect(() => {
    const token = sessionStorage.getItem('token');
    if (!token) {
      setAuthReady(true);
      return;
    }
    apiRequest('/auth/me', { skipAuthHandler: true })
      .then((currentUser) => setUser(currentUser))
      .catch(() => sessionStorage.removeItem('token'))
      .finally(() => setAuthReady(true));
  }, []);

  // Debounce search typing so we don't fire API calls on every keystroke.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadDashboard = useCallback(async () => {
    const [summary, recent] = await Promise.all([
      apiRequest('/dashboard/stats'),
      apiRequest('/incidents?page=1&limit=8&sort=newest'),
    ]);
    setStats(summary);
    setRecentItems(recent.items || []);
  }, []);

  const loadList = useCallback(async () => {
    const params = new URLSearchParams();
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (filters.status) params.set('status', filters.status);
    if (filters.priority) params.set('priority', filters.priority);
    if (filters.category) params.set('category', filters.category);
    if (filters.overdue) params.set('overdue', filters.overdue);
    if (filters.assigned) params.set('assigned', filters.assigned);
    if (filters.sort) params.set('sort', filters.sort);
    params.set('page', String(page));
    params.set('limit', '15');

    const result = await apiRequest(`/incidents?${params.toString()}`);
    setItems(result.items || []);
    setMeta({
      total: result.total || 0,
      limit: result.limit || 15,
      totalPages: result.totalPages || 1,
    });
  }, [debouncedSearch, filters, page]);

  const openIncident = useCallback(
    async (incidentId) => {
      if (!user) return;
      setError('');
      setBusy(true);
      try {
        const requests = [apiRequest(`/incidents/${incidentId}`)];
        if (user.role === 'admin' && engineers.length === 0) {
          requests.push(apiRequest('/users/engineers'));
        }
        const [incident, engineerList] = await Promise.all(requests);
        setDetail(incident);
        if (engineerList) setEngineers(engineerList);
        setView('Details');
        setHash('Details', incident._id);
      } catch (err) {
        setError(err.message);
      } finally {
        setBusy(false);
      }
    },
    [user, engineers.length]
  );

  // Sync initial hash route after authentication (supports refresh on Details/Incidents/Report).
  useEffect(() => {
    if (!user) return;
    const { view: hashView, incidentId } = parseHash();
    if (hashView === 'Details' && incidentId) {
      openIncident(incidentId);
    } else if (hashView === 'Report incident' && user.role !== 'employee') {
      setView('Dashboard');
      setHash('Dashboard');
    } else {
      setView(hashView);
    }
    loadDashboard().catch((err) => setError(err.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Reload incident list whenever search/filters/page change.
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setBusy(true);
    setError('');
    loadList()
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, loadList]);

  // Support browser back/forward navigation.
  useEffect(() => {
    const onHashChange = () => {
      if (!user) return;
      const { view: hashView, incidentId } = parseHash();
      if (hashView === 'Details' && incidentId) {
        if (detail?._id !== incidentId) {
          openIncident(incidentId);
        }
      } else if (hashView === 'Report incident' && user.role !== 'employee') {
        setView('Dashboard');
      } else {
        setView(hashView);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [user, detail?._id, openIncident]);

  const navigate = (nextView) => {
    setError('');
    setView(nextView);
    setHash(nextView);
  };

  const handleQuickFilter = (partial) => {
    setSearchInput('');
    setDebouncedSearch('');
    setFilters({ ...INITIAL_FILTERS, ...partial });
    setPage(1);
    navigate('Incidents');
  };

  const handleFilterChange = (partial) => {
    setFilters((prev) => ({ ...prev, ...partial }));
    setPage(1);
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setFilters(INITIAL_FILTERS);
    setPage(1);
  };

  const handleRefresh = async () => {
    setError('');
    setBusy(true);
    try {
      await Promise.all([
        loadDashboard(),
        loadList(),
        view === 'Details' && detail ? apiRequest(`/incidents/${detail._id}`).then(setDetail) : null,
      ]);
      showToast('Data refreshed');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCreateIncident = async (payload) => {
    setError('');
    setBusy(true);
    try {
      const created = await apiRequest('/incidents', { method: 'POST', body: payload });
      await Promise.all([loadDashboard(), loadList()]);
      setDetail(created);
      setView('Details');
      setHash('Details', created._id);
      showToast(`Incident ${created.incidentKey || ''} submitted`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleMutateDetail = async (subpath, method, body, successMessage) => {
    if (!detail) return false;
    setError('');
    setBusy(true);
    try {
      const updated = await apiRequest(`/incidents/${detail._id}${subpath}`, {
        method,
        body,
      });
      setDetail(updated);
      await Promise.all([loadDashboard(), loadList()]);
      if (successMessage) showToast(successMessage);
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteIncident = async (incidentId) => {
    setError('');
    setBusy(true);
    try {
      await apiRequest(`/incidents/${incidentId}`, { method: 'DELETE' });
      setDetail(null);
      await Promise.all([loadDashboard(), loadList()]);
      navigate('Incidents');
      showToast('Incident deleted');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (!authReady) {
    return (
      <div className="login">
        <div className="panel auth loading-screen">Loading IncidentFlow…</div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthView
        notice={authNotice}
        onClearNotice={() => setAuthNotice('')}
        onAuthenticated={(loggedInUser) => {
          setAuthNotice('');
          setUser(loggedInUser);
          setView('Dashboard');
          setHash('Dashboard');
        }}
      />
    );
  }

  const pageTitle = view === 'Details' ? 'Incident details' : view;

  return (
    <div className="shell">
      <Sidebar user={user} view={view} onNavigate={navigate} onLogout={() => handleLogout('')} />

      <main>
        <header>
          <div>
            <small className="eyebrow">INCIDENT MANAGEMENT / {user.role.toUpperCase()}</small>
            <h1>{pageTitle}</h1>
          </div>

          <div className="header-actions">
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={handleRefresh}
              disabled={busy}
              aria-label="Refresh incidents and statistics"
            >
              <RefreshIcon />
              <span>Refresh</span>
            </button>

            {user.role === 'employee' && view !== 'Report incident' && (
              <button type="button" onClick={() => navigate('Report incident')}>
                <PlusIcon />
                <span>Report incident</span>
              </button>
            )}
          </div>
        </header>

        {error && (
          <div className="banner banner-error" role="alert">
            <span>{error}</span>
            <button
              type="button"
              className="banner-dismiss"
              aria-label="Dismiss error"
              onClick={() => setError('')}
            >
              ×
            </button>
          </div>
        )}

        {busy && <div className="loading-bar" aria-label="Loading" />}

        {view === 'Dashboard' && (
          <DashboardView
            user={user}
            stats={stats}
            recentItems={recentItems}
            onOpenIncident={openIncident}
            onQuickFilter={handleQuickFilter}
            onReport={() => navigate('Report incident')}
          />
        )}

        {view === 'Incidents' && (
          <IncidentListView
            user={user}
            items={items}
            total={meta.total}
            page={page}
            limit={meta.limit}
            totalPages={meta.totalPages}
            searchInput={searchInput}
            filters={filters}
            onSearchChange={setSearchInput}
            onFilterChange={handleFilterChange}
            onClearFilters={handleClearFilters}
            onPageChange={setPage}
            onOpenIncident={openIncident}
          />
        )}

        {view === 'Report incident' && user.role === 'employee' && (
          <CreateIncidentView
            busy={busy}
            onSubmit={handleCreateIncident}
            onCancel={() => navigate('Dashboard')}
          />
        )}

        {view === 'Details' && detail && (
          <IncidentDetailView
            incident={detail}
            engineers={engineers}
            busy={busy}
            onBack={() => navigate('Incidents')}
            onMutate={handleMutateDetail}
            onDelete={handleDeleteIncident}
          />
        )}
      </main>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
