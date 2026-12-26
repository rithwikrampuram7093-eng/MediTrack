import { useCallback, useEffect, useState } from 'react';
import { setUnauthorizedHandler } from './api/client';
import { Layout } from './components/Layout';
import { AddPatientPage } from './pages/AddPatientPage';
import { DashboardPage } from './pages/DashboardPage';
import { EditPatientPage } from './pages/EditPatientPage';
import { LoginPage } from './pages/LoginPage';
import { ProfilePage } from './pages/ProfilePage';
import { PatientListPage } from './pages/PatientListPage';
import { RegisterPage } from './pages/RegisterPage';
import { authStorage } from './utils/storage';

function parseHashRoute() {
  const hash = window.location.hash.replace(/^#\/?/, '');
  const parts = hash.split('/').filter(Boolean);

  if (parts[0] === 'login') return { name: 'login', patientId: null };
  if (parts[0] === 'register') return { name: 'register', patientId: null };
  if (parts[0] === 'dashboard') return { name: 'dashboard', patientId: null };
  if (parts[0] === 'profile') return { name: 'profile', patientId: null };
  if (parts[0] === 'patients') {
    if (parts[1] === 'add') return { name: 'add-patient', patientId: null };
    if (parts[1] === 'edit' && parts[2]) {
      return { name: 'edit-patient', patientId: decodeURIComponent(parts[2]) };
    }
    return { name: 'patients', patientId: null };
  }

  return { name: null, patientId: null };
}

function buildHash(name, patientId) {
  if (name === 'login') return '#/login';
  if (name === 'register') return '#/register';
  if (name === 'dashboard') return '#/dashboard';
  if (name === 'profile') return '#/profile';
  if (name === 'patients') return '#/patients';
  if (name === 'add-patient') return '#/patients/add';
  if (name === 'edit-patient' && patientId) {
    return `#/patients/edit/${encodeURIComponent(patientId)}`;
  }
  return '#/dashboard';
}

function App() {
  const [token, setToken] = useState(() => authStorage.getToken());
  const [user, setUser] = useState(() => authStorage.getUser());
  const [route, setRoute] = useState(() => parseHashRoute());
  const [authNotice, setAuthNotice] = useState('');
  const [flashMessage, setFlashMessage] = useState('');

  const isAuthenticated = Boolean(token && user);

  const navigate = useCallback((name, patientId = null, replace = false) => {
    const targetHash = buildHash(name, patientId);
    if (replace) {
      window.history.replaceState(null, '', targetHash);
    } else if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setRoute({ name, patientId });
  }, []);

  const handleLogout = useCallback(
    (noticeMessage = '') => {
      authStorage.clearSession();
      setToken(null);
      setUser(null);
      setFlashMessage('');
      setAuthNotice(typeof noticeMessage === 'string' ? noticeMessage : '');
      navigate('login', null, true);
    },
    [navigate]
  );

  // Automatically log out and return to login if any protected request returns 401
  useEffect(() => {
    setUnauthorizedHandler((message) => {
      handleLogout(message || 'Your session has expired. Please sign in again.');
    });
    return () => setUnauthorizedHandler(null);
  }, [handleLogout]);

  // Keep route synced with browser Back / Forward buttons
  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Derive the effective route during render so guards avoid extra effect renders
  const effectiveRoute = !isAuthenticated
    ? route.name === 'register'
      ? { name: 'register', patientId: null }
      : { name: 'login', patientId: null }
    : !route.name || route.name === 'login' || route.name === 'register'
      ? { name: 'dashboard', patientId: null }
      : route;

  // Keep the URL hash aligned with the effective route
  useEffect(() => {
    const targetHash = buildHash(effectiveRoute.name, effectiveRoute.patientId);
    if (window.location.hash !== targetHash) {
      window.history.replaceState(null, '', targetHash);
    }
  }, [effectiveRoute.name, effectiveRoute.patientId]);

  const handleAuthSuccess = (nextToken, nextUser) => {
    authStorage.saveSession(nextToken, nextUser);
    setToken(nextToken);
    setUser(nextUser);
    setAuthNotice('');
    setFlashMessage('');
    navigate('dashboard', null, true);
  };

  const handleProfileUpdated = (updatedUser) => {
    authStorage.saveSession(token, updatedUser);
    setUser(updatedUser);
  };

  const handleNavigate = (name) => {
    if (name !== 'patients') {
      setFlashMessage('');
    }
    navigate(name);
  };

  const handleEditPatient = (patientId) => {
    setFlashMessage('');
    navigate('edit-patient', patientId);
  };

  const handlePatientSaved = (message) => {
    setFlashMessage(message);
    navigate('patients');
  };

  if (!isAuthenticated) {
    if (effectiveRoute.name === 'register') {
      return (
        <RegisterPage
          onRegisterSuccess={handleAuthSuccess}
          onGoLogin={() => {
            setAuthNotice('');
            navigate('login');
          }}
        />
      );
    }

    return (
      <LoginPage
        notice={authNotice}
        onClearNotice={() => setAuthNotice('')}
        onLoginSuccess={handleAuthSuccess}
        onGoRegister={() => {
          setAuthNotice('');
          navigate('register');
        }}
      />
    );
  }

  let pageContent;
  switch (effectiveRoute.name) {
    case 'profile':
      pageContent = (
        <ProfilePage user={user} onUserUpdated={handleProfileUpdated} />
      );
      break;
    case 'patients':
      pageContent = (
        <PatientListPage
          flashMessage={flashMessage}
          onClearFlash={() => setFlashMessage('')}
          onAddPatient={() => handleNavigate('add-patient')}
          onEditPatient={handleEditPatient}
        />
      );
      break;
    case 'add-patient':
      pageContent = (
        <AddPatientPage
          onCreated={handlePatientSaved}
          onCancel={() => handleNavigate('patients')}
        />
      );
      break;
    case 'edit-patient':
      pageContent = (
        <EditPatientPage
          patientId={effectiveRoute.patientId}
          onUpdated={handlePatientSaved}
          onCancel={() => handleNavigate('patients')}
        />
      );
      break;
    default:
      pageContent = (
        <DashboardPage
          user={user}
          onNavigate={handleNavigate}
          onEditPatient={handleEditPatient}
        />
      );
      break;
  }

  return (
    <Layout
      user={user}
      currentRoute={effectiveRoute.name}
      onNavigate={handleNavigate}
      onLogout={() => handleLogout('You have been logged out.')}
    >
      {pageContent}
    </Layout>
  );
}

export default App;
