import React, { useState } from 'react';
import { Login } from './components/auth/Login';
import { Register } from './components/auth/Register';
import { Layout } from './components/layout/Layout';
import { TeacherDashboard } from './components/dashboard/TeacherDashboard';
import { StudentDashboard } from './components/dashboard/StudentDashboard';
import { GuideroomDetail } from './components/dashboard/GuideroomDetail';
import { Profile } from './components/dashboard/Profile';

function App() {
    const [view, setView] = useState<'login' | 'register'>('login');
    const path = window.location.pathname;

    const token = localStorage.getItem('token'); // get token from cookies on server not on client
    const role = localStorage.getItem('role') as 'TEACHER' | 'STUDENT' | null;
    const email = localStorage.getItem('email') || 'User';

    const handleLogout = () => {
        localStorage.clear();
        window.location.href = '/';
    };

    if (!token) {
        if (path === '/register') {
            return <Register onSwitch={() => window.location.href = '/login'} />;
        }
        return view === 'login'
            ? <Login onSwitch={() => setView('register')} />
            : <Register onSwitch={() => setView('login')} />;
    }

    // Authenticated Views
    if (path === '/dashboard' || path === '/') {
        return (
            <Layout
                userRole={role || 'STUDENT'}
                userName={email}
                onLogout={handleLogout}
            >
                {role === 'TEACHER' ? <TeacherDashboard /> : <StudentDashboard />}
            </Layout>
        );
    }

    if (path.startsWith('/guiderooms/')) {
        return (
            <Layout
                userRole={role || 'STUDENT'}
                userName={email}
                onLogout={handleLogout}
            >
                <GuideroomDetail />
            </Layout>
        );
    }

    if (path === '/profile') {
        return (
            <Layout userRole={role || 'STUDENT'} userName={email} onLogout={handleLogout}>
                <Profile />
            </Layout>
        );
    }

    // Default authenticated fallback
    return (
        <Layout userRole={role || 'STUDENT'} userName={email} onLogout={handleLogout}>
            <div className="text-center py-20">
                <h2 className="text-2xl font-light text-slate-800">This sanctuary is wide, but this corner is empty.</h2>
                <button onClick={() => window.location.href = '/dashboard'} className="mt-4 text-peace-primary underline">Return to Dashboard</button>
            </div>
        </Layout>
    );
}

export default App;
