import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Users, GraduationCap, Loader2, ClipboardList, ChevronRight } from 'lucide-react';
import { api } from '../../services/api';
import { GuideroomForm } from './GuideroomForm';
import { AnimatePresence } from 'framer-motion';
import { GradingHub } from './GradingHub';

interface Guideroom {
    id: number;
    name: string;
    description: string;
    created_at: string;
}

interface Assignment {
    id: number;
    title: string;
    due_date: string;
    submission_type: string;
    guideroom_id: number;
    guideroom?: {
        name: string;
    };
}

export const TeacherDashboard: React.FC = () => {
    const [rooms, setRooms] = useState<Guideroom[]>([]);
    const [assignments, setAssignments] = useState<Assignment[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);

    const fetchRooms = async () => {
        try {
            console.log('[TeacherDashboard] Fetching rooms...');
            const res = await api.get('/guiderooms/my');
            if (res.ok) {
                const data = await res.json();
                console.log('[TeacherDashboard] Rooms loaded:', data);
                setRooms(data);
            } else {
                console.error('[TeacherDashboard] Failed to fetch rooms. Status:', res.status);
            }
        } catch (err) {
            console.error('[TeacherDashboard] Error fetching rooms:', err);
        }
    };

    const fetchAllAssignments = async () => {
        try {
            console.log('[TeacherDashboard] Fetching all assignments...');
            const res = await api.get('/assignments/my');
            if (res.ok) {
                const data = await res.json();
                console.log('[TeacherDashboard] Assignments loaded:', data);
                setAssignments(data);
            } else {
                const errText = await res.text();
                console.error('[TeacherDashboard] Failed to fetch assignments. Status:', res.status, errText);
            }
        } catch (err) {
            console.error('[TeacherDashboard] Error fetching assignments:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const fetchData = async () => {
            await Promise.all([fetchRooms(), fetchAllAssignments()]);
        };
        fetchData();
    }, []);

    if (selectedAssignment) {
        return (
            <GradingHub
                assignmentId={selectedAssignment.id}
                assignmentTitle={selectedAssignment.title}
                onBack={() => {
                    setSelectedAssignment(null);
                    fetchAllAssignments();
                }}
            />
        );
    }

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-1000">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-slate-800">Your Classrooms</h1>
                    <p className="text-slate-500 font-light">Manage your learning spaces and students.</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Add Room Button */}
                <motion.button
                    whileHover={{ scale: 1.02 }}
                    onClick={() => setShowForm(true)}
                    className="p-8 bg-gradient-to-br from-peace-primary to-indigo-600 text-white rounded-3xl shadow-lg flex flex-col items-center justify-center gap-4 min-h-[200px] group"
                >
                    <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Plus size={32} />
                    </div>
                    <div className="text-center">
                        <p className="font-bold text-lg">Create New Room</p>
                        <p className="text-sm opacity-80">Start a new learning sanctuary</p>
                    </div>
                </motion.button>

                {loading ? (
                    <div className="col-span-2 flex items-center justify-center min-h-[200px]">
                        <Loader2 className="animate-spin text-peace-primary" size={48} />
                    </div>
                ) : (
                    rooms.map(room => (
                        <motion.div
                            key={room.id}
                            whileHover={{ y: -4 }}
                            onClick={() => {
                                console.log('[TeacherDashboard] Navigating to room:', room.id);
                                window.location.href = `/guiderooms/${room.id}`;
                            }}
                            className="p-8 bg-white rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-between min-h-[200px] cursor-pointer group"
                        >
                            <div className="space-y-4">
                                <div className="w-12 h-12 bg-peace-primary/10 text-peace-primary rounded-2xl flex items-center justify-center">
                                    <GraduationCap size={24} />
                                </div>
                                <div>
                                    <h3 className="text-xl font-bold text-slate-800 group-hover:text-peace-primary transition-colors">{room.name}</h3>
                                    <p className="text-sm text-slate-400 line-clamp-2 mt-1">{room.description}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 text-xs text-slate-400 mt-4">
                                <Users size={14} />
                                <span>Manage Students</span>
                            </div>
                        </motion.div>
                    ))
                )}
            </div>

            {/* All Assignments Section */}
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-2xl font-bold text-slate-800">All Assignments</h2>
                        <p className="text-slate-500 text-sm">View and manage all assignments across your classrooms</p>
                    </div>
                </div>

                <div className="bg-white rounded-[32px] border border-slate-50 shadow-sm overflow-hidden">
                    {assignments.length === 0 ? (
                        <div className="flex flex-col items-center justify-center p-20 text-center space-y-4">
                            <ClipboardList size={48} className="text-slate-100" />
                            <p className="text-slate-400 italic">No assignments yet. Create one in a classroom to get started.</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-50">
                            {assignments.map(assignment => (
                                <div
                                    key={assignment.id}
                                    className="p-6 flex items-center justify-between hover:bg-slate-50/50 group cursor-pointer"
                                    onClick={() => setSelectedAssignment(assignment)}
                                >
                                    <div className="flex items-center gap-4 flex-1">
                                        <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-500 flex items-center justify-center">
                                            <ClipboardList size={20} />
                                        </div>
                                        <div>
                                            <p className="font-bold text-slate-700 group-hover:text-peace-primary transition-colors">{assignment.title}</p>
                                            <p className="text-xs text-slate-400">
                                                {assignment.guideroom?.name || 'Unknown Room'} • Due {new Date(assignment.due_date).toLocaleDateString()}
                                            </p>
                                        </div>
                                    </div>
                                    <button className="p-2 bg-slate-50 text-slate-400 rounded-xl group-hover:bg-peace-primary group-hover:text-white transition-all">
                                        <ChevronRight size={16} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <AnimatePresence>
                {showForm && (
                    <GuideroomForm
                        onClose={() => setShowForm(false)}
                        onSuccess={() => {
                            setShowForm(false);
                            fetchRooms();
                        }}
                    />
                )}
            </AnimatePresence>
        </div>
    );
};
