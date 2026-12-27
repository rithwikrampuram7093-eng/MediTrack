import { useCallback, useEffect, useState } from 'react';
import { setUnauthorizedHandler } from './api/client';
import { Layout } from './components/Layout';
import { AddPatientPage } from './pages/AddPatientPage';
import { DashboardPage } from './pages/DashboardPage';
import { DepartmentManagementPage } from './pages/DepartmentManagementPage';
import { DoctorDetailPage } from './pages/DoctorDetailPage';
import { DoctorFormPage } from './pages/DoctorFormPage';
import { DoctorListPage } from './pages/DoctorListPage';
import { EditPatientPage } from './pages/EditPatientPage';
import { LoginPage } from './pages/LoginPage';
import { ProfilePage } from './pages/ProfilePage';
import { PatientListPage } from './pages/PatientListPage';
import { RegisterPage } from './pages/RegisterPage';
import { authStorage } from './utils/storage';

function parseHashRoute() {
  const hash = window.location.hash.replace(/^#\/?/, '');
  const parts = hash.split('/').filter(Boolean);

  if (parts[0] === 'login') return { name: 'login', entityId: null };
  if (parts[0] === 'register') return { name: 'register', entityId: null };
  if (parts[0] === 'dashboard') return { name: 'dashboard', entityId: null };
  if (parts[0] === 'profile') return { name: 'profile', entityId: null };
  if (parts[0] === 'patients') {
    if (parts[1] === 'add') return { name: 'add-patient', entityId: null };
    if (parts[1] === 'edit' && parts[2]) {
      return { name: 'edit-patient', entityId: decodeURIComponent(parts[2]) };
    }
    return { name: 'patients', entityId: null };
  }
  if (parts[0] === 'doctors') {
    if (parts[1] === 'add') return { name: 'doctor-add', entityId: null };
    if (parts[1] === 'edit' && parts[2]) {
      return { name: 'doctor-edit', entityId: decodeURIComponent(parts[2]) };
    }
    if (parts[1]) return { name: 'doctor-detail', entityId: decodeURIComponent(parts[1]) };
    return { name: 'doctors', entityId: null };
  }
  if (parts[0] === 'departments') return { name: 'departments', entityId: null };

  return { name: null, entityId: null };
}

function buildHash(name, entityId) {
  if (name === 'login') return '#/login';
  if (name === 'register') return '#/register';
  if (name === 'dashboard') return '#/dashboard';
  if (name === 'profile') return '#/profile';
  if (name === 'patients') return '#/patients';
  if (name === 'add-patient') return '#/patients/add';
  if (name === 'edit-patient' && entityId) {
    return `#/patients/edit/${encodeURIComponent(entityId)}`;
  }
  if (name === 'doctors') return '#/doctors';
  if (name === 'doctor-add') return '#/doctors/add';
  if (name === 'doctor-edit' && entityId) return `#/doctors/edit/${encodeURIComponent(entityId)}`;
  if (name === 'doctor-detail' && entityId) return `#/doctors/${encodeURIComponent(entityId)}`;
  if (name === 'departments') return '#/departments';
  return '#/dashboard';
}

function App() {
  const [token, setToken] = useState(() => authStorage.getToken());
  const [user, setUser] = useState(() => authStorage.getUser());
  const [route, setRoute] = useState(() => parseHashRoute());
  const [authNotice, setAuthNotice] = useState('');
  const [flashMessage, setFlashMessage] = useState('');

  const isAuthenticated = Boolean(token && user);

  const navigate = useCallback((name, entityId = null, replace = false) => {
    const targetHash = buildHash(name, entityId);
    if (replace) {
      window.history.replaceState(null, '', targetHash);
    } else if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setRoute({ name, entityId });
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
  const isAdminOnlyRoute =
    route.name === 'departments' ||
    route.name === 'doctor-add' ||
    route.name === 'doctor-edit';
  const effectiveRoute = !isAuthenticated
    ? route.name === 'register'
      ? { name: 'register', entityId: null }
      : { name: 'login', entityId: null }
    : isAdminOnlyRoute && user?.role !== 'admin'
      ? { name: route.name.startsWith('doctor-') ? 'doctors' : 'dashboard', entityId: null }
      : !route.name || route.name === 'login' || route.name === 'register'
        ? { name: 'dashboard', entityId: null }
        : route;

  // Keep the URL hash aligned with the effective route
  useEffect(() => {
    const targetHash = buildHash(effectiveRoute.name, effectiveRoute.entityId);
    if (window.location.hash !== targetHash) {
      window.history.replaceState(null, '', targetHash);
    }
  }, [effectiveRoute.name, effectiveRoute.entityId]);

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

  const handleDoctorSaved = (doctor) => {
    navigate('doctor-detail', doctor._id);
  };

  const handleEditDoctor = (doctorId) => {
    navigate('doctor-edit', doctorId);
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
    case 'doctors':
      pageContent = (
        <DoctorListPage
          user={user}
          onViewDoctor={(doctorId) => navigate('doctor-detail', doctorId)}
          onAddDoctor={() => navigate('doctor-add')}
          onEditDoctor={handleEditDoctor}
        />
      );
      break;
    case 'doctor-detail':
      pageContent = (
        <DoctorDetailPage
          doctorId={effectiveRoute.entityId}
          isAdmin={user?.role === 'admin'}
          onBack={() => navigate('doctors')}
          onEdit={() => handleEditDoctor(effectiveRoute.entityId)}
        />
      );
      break;
    case 'doctor-add':
    case 'doctor-edit':
      pageContent = (
        <DoctorFormPage
          doctorId={effectiveRoute.name === 'doctor-edit' ? effectiveRoute.entityId : null}
          onSaved={handleDoctorSaved}
          onCancel={() => navigate('doctors')}
        />
      );
      break;
    case 'departments':
      pageContent = (
        <DepartmentManagementPage
          onViewDoctor={(doctorId) => navigate('doctor-detail', doctorId)}
        />
      );
      break;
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
          patientId={effectiveRoute.entityId}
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
