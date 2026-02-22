import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Book, ClipboardCheck, Sparkles, Loader2, RefreshCw } from 'lucide-react';
import { api } from '../../services/api';
import { AssignmentDetail } from './AssignmentDetail';

interface Guideroom {
    id: number;
    name: string;
    description: string;
}

interface AssignmentRecipient {
    assignment_id: number;
    is_completed: boolean;
    grade?: string;
    assignment: {
        title: string;
        due_date: string;
        submission_type: string;
        guideroom_id: number;
    };
}

export const StudentDashboard: React.FC = () => {
    const [rooms, setRooms] = useState<Guideroom[]>([]);
    const [tasks, setTasks] = useState<AssignmentRecipient[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [selectedAssignmentId, setSelectedAssignmentId] = useState<number | null>(null);

    const fetchTasks = async () => {
        try {
            console.log('[StudentDashboard] Fetching tasks from /assignments/my...');
            const res = await api.get('/assignments/my');
            if (res.ok) {
                const data = await res.json();
                console.log('[StudentDashboard] Tasks loaded:', data);
                setTasks(data);
            } else {
                const errText = await res.text();
                console.error('[StudentDashboard] Failed to fetch tasks. Status:', res.status, errText);
            }
        } catch (err) {
            console.error('[StudentDashboard] Error fetching tasks:', err);
        }
    };

    const handleRefresh = async () => {
        setRefreshing(true);
        try {
            const [roomsRes, tasksRes] = await Promise.all([
                api.get('/guiderooms/my'),
                api.get('/assignments/my')
            ]);
            if (roomsRes.ok) setRooms(await roomsRes.json());
            if (tasksRes.ok) {
                const data = await tasksRes.json();
                setTasks(data);
            }
        } catch (err) {
            console.error("Failed to refresh", err);
        }
        setRefreshing(false);
    };

    useEffect(() => {
        const fetchData = async () => {
            try {
                console.log('[StudentDashboard] Initial data load...');
                const [roomsRes, tasksRes] = await Promise.all([
                    api.get('/guiderooms/my'),
                    api.get('/assignments/my')
                ]);

                if (roomsRes.ok) {
                    const roomData = await roomsRes.json();
                    console.log('[StudentDashboard] Rooms loaded:', roomData);
                    setRooms(roomData);
                } else {
                    console.error('[StudentDashboard] Failed to load rooms. Status:', roomsRes.status);
                }

                if (tasksRes.ok) {
                    const taskData = await tasksRes.json();
                    console.log('[StudentDashboard] Tasks loaded on init:', taskData);
                    setTasks(taskData);
                } else {
                    const errText = await tasksRes.text();
                    console.error('[StudentDashboard] Failed to load tasks. Status:', tasksRes.status, errText);
                }
            } catch (err) {
                console.error('[StudentDashboard] Error during initial load:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    if (selectedAssignmentId) {
        return (
            <AssignmentDetail
                assignmentId={selectedAssignmentId}
                onBack={() => {
                    setSelectedAssignmentId(null);
                    fetchTasks();
                }}
            />
        );
    }

    if (loading) {
        return (
            <div className="h-96 flex items-center justify-center">
                <Loader2 className="animate-spin text-peace-primary" size={48} />
            </div>
        );
    }

    return (
        <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-1000">
            <section className="space-y-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Sparkles size={20} className="text-amber-400 animate-pulse" />
                        <h2 className="text-2xl font-bold text-slate-800">Active Learning Spaces</h2>
                    </div>
                    <button
                        onClick={handleRefresh}
                        disabled={refreshing}
                        className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-2xl text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-50"
                    >
                        <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
                        <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
                    </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {rooms.length === 0 ? (
                        <p className="text-slate-400 italic py-4">You aren't enrolled in any spaces yet. Breathe easy, they will appear once your teachers add you.</p>
                    ) : (
                        rooms.map(room => (
                            <motion.div
                                key={room.id}
                                whileHover={{ y: -4 }}
                                onClick={() => {
                                    console.log('[StudentDashboard] Navigating to room:', room.id);
                                    window.location.href = `/guiderooms/${room.id}`;
                                }}
                                className="p-8 bg-white rounded-3xl border border-slate-100 shadow-sm flex items-center justify-between group cursor-pointer"
                            >
                                <div className="flex items-center gap-6">
                                    <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center">
                                        <Book size={32} />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-bold text-slate-800 group-hover:text-peace-primary transition-colors">{room.name}</h3>
                                        <p className="text-sm text-slate-400 italic line-clamp-1">{room.description}</p>
                                    </div>
                                </div>
                                <button className="px-6 py-2 bg-slate-50 group-hover:bg-emerald-600 group-hover:text-white rounded-2xl text-xs font-bold text-slate-500">Go to Space</button>
                            </motion.div>
                        ))
                    )}
                </div>
            </section>

            <section className="space-y-6">
                <div className="flex items-center gap-3">
                    <ClipboardCheck size={20} className="text-indigo-400" />
                    <h2 className="text-2xl font-bold text-slate-800">Your Gentle Reminders</h2>
                </div>

                <div className="bg-white rounded-[32px] border border-slate-50 shadow-sm overflow-hidden">
                    {tasks.length === 0 ? (
                        <div className="p-12 text-center text-slate-400 italic">No tasks are calling for your attention. Enjoy the quiet.</div>
                    ) : (
                        tasks.map((t) => (
                            <div
                                key={t.assignment_id}
                                onClick={() => setSelectedAssignmentId(t.assignment_id)}
                                className="p-6 flex items-center justify-between border-b border-slate-50 last:border-0 hover:bg-slate-50/50 cursor-pointer group"
                            >
                                <div className="flex items-center gap-4">
                                    <div className={`w-2 h-2 rounded-full ${t.is_completed ? 'bg-slate-200' : 'bg-amber-400'}`} />
                                    <div>
                                        <p className="font-bold text-slate-700 group-hover:text-peace-primary transition-colors">{t.assignment.title}</p>
                                        <p className="text-xs text-slate-400 italic">Due by {new Date(t.assignment.due_date).toLocaleDateString()}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <span className={`text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-lg ${t.is_completed ? 'text-slate-400 bg-slate-50' : 'text-amber-600 bg-amber-50'}`}>
                                        {t.is_completed ? 'Completed' : 'Pending'}
                                    </span>
                                    <button
                                        className="text-xs font-bold text-peace-primary opacity-0 group-hover:opacity-100 transition-opacity px-2 py-1"
                                    >
                                        View Task
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </section>
        </div>
    );
};
