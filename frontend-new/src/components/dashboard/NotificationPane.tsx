import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, BellOff, Check, X, Loader2 } from 'lucide-react';
import { api } from '../../services/api';

interface Notification {
    id: number;
    message: string;
    created_at: string;
    read_at: string | null;
}

export const NotificationPane: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchNotifications = async () => {
            try {
                const res = await api.get('/notifications/');
                if (res.ok) setNotifications(await res.json());
            } catch (err) {
                console.error("Failed to fetch notifications", err);
            } finally {
                setLoading(false);
            }
        };
        fetchNotifications();
    }, []);

    const markAsRead = async (id: number) => {
        try {
            const res = await api.patch(`/notifications/${id}/read`, {});
            if (res.ok) {
                setNotifications(notifications.map(n => n.id === id ? { ...n, read_at: new Date().toISOString() } : n));
            }
        } catch (err) {
            console.error("Failed to mark as read", err);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="fixed top-0 right-0 h-full w-full max-w-sm bg-white/95 backdrop-blur-xl shadow-2xl z-[60] border-l border-slate-100 flex flex-col"
        >
            <div className="p-8 border-b border-slate-50 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Bell size={20} className="text-peace-primary" />
                    <h2 className="text-lg font-bold text-slate-800">Breath of Life</h2>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full">
                    <X size={20} className="text-slate-400" />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {loading ? (
                    <div className="flex items-center justify-center h-40">
                        <Loader2 className="animate-spin text-peace-primary" size={24} />
                    </div>
                ) : notifications.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
                        <BellOff size={48} className="text-slate-100" />
                        <p className="text-slate-400 italic text-sm">Quiet moments. No new messages.</p>
                    </div>
                ) : (
                    notifications.map(note => (
                        <div
                            key={note.id}
                            className={`p-6 rounded-3xl border transition-all ${note.read_at ? 'bg-slate-50/50 border-transparent opacity-60' : 'bg-white border-slate-100 shadow-sm'}`}
                        >
                            <div className="flex items-start justify-between gap-4">
                                <p className={`text-sm leading-relaxed ${note.read_at ? 'text-slate-500 line-through' : 'text-slate-700'}`}>
                                    {note.message}
                                </p>
                                {!note.read_at && (
                                    <button
                                        onClick={() => markAsRead(note.id)}
                                        className="p-1.5 bg-peace-primary/10 text-peace-primary rounded-lg hover:bg-peace-primary hover:text-white transition-colors"
                                    >
                                        <Check size={14} />
                                    </button>
                                )}
                            </div>
                            <p className="text-[10px] text-slate-400 mt-3 font-medium uppercase tracking-widest">
                                {new Date(note.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                        </div>
                    ))
                )}
            </div>

            <div className="p-8 bg-slate-50/50 border-t border-slate-100">
                <button
                    onClick={onClose}
                    className="w-full py-3 bg-slate-900 text-white rounded-2xl text-xs font-bold uppercase tracking-widest shadow-lg shadow-slate-900/10"
                >
                    Return to Center
                </button>
            </div>
        </motion.div>
    );
};
