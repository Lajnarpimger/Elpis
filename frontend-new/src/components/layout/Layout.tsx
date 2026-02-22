import React, { useState } from 'react';
import {
    Home,
    BookOpen,
    ClipboardList,
    Bell,
    LogOut,
    User
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { NotificationPane } from '../dashboard/NotificationPane';

// use zustand or redux toolkit for state handling 

interface LayoutProps {
    children: React.ReactNode;
    userRole: 'TEACHER' | 'STUDENT';
    userName: string;
    onLogout: () => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, userRole, userName, onLogout }) => {
    const [showNotifications, setShowNotifications] = useState(false);
    const navItems = [
        { icon: Home, label: 'Dashboard', id: 'home' },
        { icon: BookOpen, label: userRole === 'TEACHER' ? 'My Guiderooms' : 'My Learning Spaces', id: 'rooms' },
        { icon: ClipboardList, label: 'Tasks & Assignments', id: 'tasks' },
        { icon: Bell, label: 'Notifications', id: 'notifications' },
    ];

    return (
        <div className="flex h-screen bg-peace-bg font-sans overflow-hidden">
            {/* Sidebar */}
            <motion.aside
                initial={{ x: -100, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                className="w-72 bg-white/80 backdrop-blur-xl border-r border-slate-100 flex flex-col p-6 space-y-8 z-20"
            >
                <div className="flex items-center gap-3 px-2">
                    <div className="w-10 h-10 bg-peace-primary rounded-2xl flex items-center justify-center text-white shadow-lg shadow-peace-primary/20">
                        <BookOpen size={24} />
                    </div>
                    <span className="text-xl font-bold text-slate-800 tracking-tight">Sanctuary</span>
                </div>

                <nav className="flex-1 space-y-1">
                    {navItems.map((item) => (
                        <button
                            key={item.id}
                            onClick={() => {
                                if (item.id === 'home') {
                                    window.location.href = '/dashboard';
                                } else if (item.id === 'rooms') {
                                    // Stay on dashboard - rooms are shown there
                                    window.location.href = '/dashboard';
                                } else if (item.id === 'tasks') {
                                    // Stay on dashboard - tasks are shown there
                                    window.location.href = '/dashboard';
                                } else if (item.id === 'notifications') {
                                    setShowNotifications(true);
                                }
                            }}
                            className="w-full flex items-center gap-4 px-4 py-3 text-slate-500 hover:text-peace-primary hover:bg-peace-primary/5 rounded-2xl group"
                        >
                            <item.icon size={20} className="group-hover:scale-110" />
                            <span className="text-sm font-medium">{item.label}</span>
                        </button>
                    ))}
                </nav>

                <div className="pt-6 border-t border-slate-50 space-y-4">
                    <button
                        onClick={() => window.location.href = '/profile'}
                        className="w-full flex items-center gap-3 px-4 hover:bg-slate-50 transition-colors py-2 rounded-2xl group"
                    >
                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 group-hover:bg-peace-primary group-hover:text-white transition-all">
                            <User size={16} />
                        </div>
                        <div className="flex flex-col text-left">
                            <span className="text-xs font-bold text-slate-800 truncate max-w-[120px] group-hover:text-peace-primary transition-all">{userName}</span>
                            <span className="text-[10px] text-slate-400 uppercase tracking-widest">{userRole} Settings</span>
                        </div>
                    </button>
                    <button
                        onClick={onLogout}
                        className="w-full flex items-center gap-4 px-4 py-3 text-slate-400 hover:text-red-400 hover:bg-red-50 rounded-2xl group"
                    >
                        <LogOut size={20} className="group-hover:-translate-x-1 transition-transform" />
                        <span className="text-sm font-medium">Rest & Exit</span>
                    </button>
                </div>
            </motion.aside>

            {/* Main Content */}
            <main className="flex-1 overflow-y-auto overflow-x-hidden relative">
                <header className="sticky top-0 h-20 bg-peace-bg/80 backdrop-blur-md z-10 flex items-center justify-between px-10">
                    <h2 className="text-xl font-light text-slate-500 italic">Welcome back, {userName.split(' ')[0]}.</h2>
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => setShowNotifications(true)}
                            className="p-3 text-slate-400 hover:text-peace-primary hover:bg-peace-primary/5 rounded-2xl transition-all relative group"
                        >
                            <Bell size={20} />
                            <span className="absolute top-3 right-3 w-2 h-2 bg-amber-400 rounded-full border-2 border-white group-hover:scale-125 transition-transform" />
                        </button>
                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            className="px-5 py-2.5 bg-white border border-slate-100 rounded-2xl text-sm font-medium text-slate-600 shadow-sm"
                        >
                            Need help?
                        </motion.button>
                        {userRole === 'TEACHER' && (
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                className="px-5 py-2.5 bg-peace-primary text-white rounded-2xl text-sm font-medium shadow-lg shadow-peace-primary/20"
                            >
                                New Guideroom
                            </motion.button>
                        )}
                    </div>
                </header>

                <div className="p-10 max-w-7xl mx-auto">
                    {children}
                </div>
            </main>

            <AnimatePresence>
                {showNotifications && (
                    <NotificationPane onClose={() => setShowNotifications(false)} />
                )}
            </AnimatePresence>
        </div>
    );
};
