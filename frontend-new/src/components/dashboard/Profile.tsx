import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
    User,
    Mail,
    Phone,
    MapPin,
    Briefcase,
    Shield,
    Save,
    Loader2,
    LogOut,
    Key
} from 'lucide-react';
import { api } from '../../services/api';

export const Profile: React.FC = () => {
    const [user, setUser] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const fetchUser = async () => {
            try {
                const res = await api.get('/auth/me');
                if (res.ok) setUser(await res.json());
            } catch (err) {
                console.error("Failed to fetch profile", err);
            } finally {
                setLoading(false);
            }
        };
        fetchUser();
    }, []);

    const handleLogout = () => {
        localStorage.removeItem('token');
        window.location.href = '/login';
    };

    if (loading) return (
        <div className="h-96 flex items-center justify-center">
            <Loader2 className="animate-spin text-peace-primary" size={48} />
        </div>
    );

    return (
        <div className="max-w-4xl mx-auto space-y-12 animate-in fade-in duration-1000">
            {/* Header */}
            <div className="flex items-end justify-between">
                <div className="flex items-center gap-8">
                    <div className="w-24 h-24 bg-peace-primary/10 rounded-[32px] flex items-center justify-center text-peace-primary text-4xl font-bold border-4 border-white shadow-xl shadow-peace-primary/5">
                        {user?.name?.charAt(0)}
                    </div>
                    <div>
                        <h1 className="text-4xl font-bold text-slate-800">{user?.name}</h1>
                        <p className="text-slate-500 font-light italic">{user?.role === 'TEACHER' ? 'Guiding the path of knowledge' : 'On a journey of discovery'}</p>
                    </div>
                </div>
                <button
                    onClick={handleLogout}
                    className="px-6 py-3 border-2 border-slate-100 text-slate-400 hover:text-red-400 hover:border-red-50 hover:bg-red-50 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 group"
                >
                    <LogOut size={16} className="group-hover:-translate-x-1" />
                    Breathe Out & Sign Out
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                {/* Info Cards */}
                <div className="md:col-span-2 space-y-8">
                    <div className="p-10 bg-white rounded-[40px] border border-slate-50 shadow-sm space-y-10">
                        <section className="space-y-6">
                            <div className="flex items-center gap-3">
                                <User size={20} className="text-indigo-400" />
                                <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400">Personal Details</h3>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-300 uppercase tracking-tighter px-1">Full Name</label>
                                    <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl text-slate-600 font-medium">
                                        <User size={16} className="text-slate-300" />
                                        {user?.name}
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-300 uppercase tracking-tighter px-1">Email Address</label>
                                    <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl text-slate-600 font-medium">
                                        <Mail size={16} className="text-slate-300" />
                                        {user?.email}
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-300 uppercase tracking-tighter px-1">Phone Number</label>
                                    <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl text-slate-600 font-medium italic opacity-60">
                                        <Phone size={16} className="text-slate-300" />
                                        {user?.phone_number || "Not provided"}
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-300 uppercase tracking-tighter px-1">Address</label>
                                    <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl text-slate-600 font-medium italic opacity-60">
                                        <MapPin size={16} className="text-slate-300" />
                                        {user?.address || "Not provided"}
                                    </div>
                                </div>
                            </div>
                        </section>

                        <section className="space-y-6 pt-6 border-t border-slate-50">
                            <div className="flex items-center gap-3">
                                <Briefcase size={20} className="text-amber-400" />
                                <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400">Professional Information</h3>
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-bold text-slate-300 uppercase tracking-tighter px-1">Academic Role</label>
                                <div className="inline-flex items-center gap-3 p-4 bg-indigo-50 text-indigo-600 rounded-2xl font-bold text-sm">
                                    <Shield size={16} />
                                    {user?.role}
                                </div>
                            </div>
                            {user?.role === 'TEACHER' && (
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-300 uppercase tracking-tighter px-1">Specialized Subject</label>
                                    <div className="p-4 bg-slate-50 rounded-2xl text-slate-700 font-bold border-l-4 border-peace-primary">
                                        {user?.subject || "General Education"}
                                    </div>
                                </div>
                            )}
                        </section>
                    </div>
                </div>

                {/* Account Security */}
                <div className="space-y-8">
                    <div className="p-8 bg-slate-900 rounded-[40px] text-white shadow-xl space-y-8">
                        <div className="flex items-center gap-3 opacity-60">
                            <Key size={20} />
                            <h3 className="text-xs font-bold uppercase tracking-widest">Account Security</h3>
                        </div>
                        <p className="text-sm font-light leading-relaxed opacity-60 italic">
                            Keep your sanctuary secure by regularly updating your credentials.
                        </p>
                        <button className="w-full py-4 bg-white/10 hover:bg-white/20 text-white rounded-2xl text-xs font-bold transition-all flex items-center justify-center gap-2">
                            <Key size={14} />
                            Change Password
                        </button>
                    </div>

                    <div className="p-8 bg-peace-primary rounded-[40px] text-white shadow-xl shadow-peace-primary/20">
                        <p className="text-xs font-light leading-relaxed opacity-80 italic">
                            "The beautiful thing about learning is that nobody can take it away from you."
                        </p>
                        <p className="text-[10px] font-bold uppercase tracking-widest mt-4 opacity-40">B.B. King</p>
                    </div>
                </div>
            </div>
        </div>
    );
};
