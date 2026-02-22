import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Users,
    UserPlus,
    ArrowLeft,
    Loader2,
    X,
    ClipboardList,
    ShieldAlert,
    Plus,
    ChevronRight,
    Trash2
} from 'lucide-react';
import { api } from '../../services/api';
import { AssignmentForm } from './AssignmentForm';
import { GradingHub } from './GradingHub';

interface Student {
    id: number;
    name: string;
    email: string;
}

interface Guideroom {
    id: number;
    name: string;
    description: string;
}

interface Assignment {
    id: number;
    title: string;
    due_date: string;
    submission_type: string;
}

export const GuideroomDetail: React.FC = () => {
    const roomId = window.location.pathname.split('/').pop();
    const userRole = localStorage.getItem('role') as 'TEACHER' | 'STUDENT' | null;

    const [room, setRoom] = useState<Guideroom | null>(null);
    const [students, setStudents] = useState<Student[]>([]);
    const [assignments, setAssignments] = useState<Assignment[]>([]);
    const [loading, setLoading] = useState(true);
    const [enrollEmail, setEnrollEmail] = useState('');
    const [enrolling, setEnrolling] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [showAssignmentForm, setShowAssignmentForm] = useState(false);
    const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
    const [activeTab, setActiveTab] = useState<'roster' | 'curriculum'>('curriculum');

    const fetchAssignments = async () => {
        if (!roomId) return;
        try {
            console.log(`[GuideroomDetail] Fetching assignments for room ${roomId} as ${userRole}...`);
            const res = await api.get(`/guiderooms/${roomId}/assignments`);
            if (res.ok) {
                const data = await res.json();
                console.log(`[GuideroomDetail] Assignments loaded (${data.length}):`, data);
                setAssignments(data);
            } else {
                const errText = await res.text();
                console.error(`[GuideroomDetail] Failed to load assignments. Status: ${res.status}`, errText);
            }
        } catch (err) {
            console.error('[GuideroomDetail] Error fetching assignments:', err);
        }
    };

    useEffect(() => {
        const fetchDetails = async () => {
            if (!roomId) return;
            try {
                console.log(`[GuideroomDetail] Loading room ${roomId} for role: ${userRole}`);
                const roomRes = await api.get(`/guiderooms/${roomId}`);
                if (roomRes.ok) {
                    const roomData = await roomRes.json();
                    console.log('[GuideroomDetail] Room data:', roomData);
                    setRoom(roomData);
                } else {
                    console.error(`[GuideroomDetail] Failed to load room. Status: ${roomRes.status}`);
                }

                // Only fetch students if teacher
                if (userRole === 'TEACHER') {
                    const studentsRes = await api.get(`/guiderooms/${roomId}/students`);
                    if (studentsRes.ok) {
                        const studentsData = await studentsRes.json();
                        console.log('[GuideroomDetail] Students loaded:', studentsData);
                        setStudents(studentsData);
                    } else {
                        console.error(`[GuideroomDetail] Failed to load students. Status: ${studentsRes.status}`);
                    }
                }

                await fetchAssignments();
            } catch (err) {
                console.error('[GuideroomDetail] Uncaught error loading room details:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchDetails();
    }, [roomId, userRole]);

    if (selectedAssignment) {
        return (
            <GradingHub
                assignmentId={selectedAssignment.id}
                assignmentTitle={selectedAssignment.title}
                onBack={() => {
                    setSelectedAssignment(null);
                    fetchAssignments();
                }}
            />
        );
    }

    const handleEnroll = async (e: React.FormEvent) => {
        e.preventDefault();
        setEnrolling(true);
        setError(null);

        try {
            const res = await api.post('/guiderooms/enroll', {
                room_id: Number(roomId),
                student_email: enrollEmail
            });

            if (res.ok) {
                setEnrollEmail('');
                const studentsRes = await api.get(`/guiderooms/${roomId}/students`);
                if (studentsRes.ok) setStudents(await studentsRes.json());
            } else {
                const data = await res.json();
                setError(data.detail || "Unable to add student.");
            }
        } catch (err) {
            setError("Connection failed.");
        } finally {
            setEnrolling(false);
        }
    };

    const handleRemove = async (studentId: number) => {
        if (!window.confirm("Gently remove this student from the room?")) return;

        try {
            const res = await api.delete(`/guiderooms/${roomId}/students/${studentId}`);
            if (res.ok) {
                setStudents(students.filter(s => s.id !== studentId));
            }
        } catch (err) {
            console.error("Failed to remove student", err);
        }
    };

    const handleDeleteAssignment = async (assignmentId: number) => {
        if (!window.confirm("Archive this assignment? Students will no longer see it.")) return;

        try {
            const res = await api.delete(`/guiderooms/${roomId}/assignments/${assignmentId}`);
            if (res.ok) {
                // Immediately update local state
                setAssignments(prev => prev.filter(a => a.id !== assignmentId));
                console.log(`Assignment ${assignmentId} deleted successfully`);
            } else {
                console.error("Failed to delete assignment:", await res.text());
            }
        } catch (err) {
            console.error("Failed to delete assignment", err);
        }
    };

    if (loading) return (
        <div className="h-96 flex items-center justify-center">
            <Loader2 className="animate-spin text-peace-primary" size={48} />
        </div>
    );

    if (!room) return (
        <div className="text-center py-20 space-y-4">
            <ShieldAlert size={48} className="mx-auto text-slate-200" />
            <h2 className="text-2xl font-light text-slate-800">This sanctuary is missing.</h2>
            <button onClick={() => window.location.href = '/dashboard'} className="text-peace-primary underline">Go back</button>
        </div>
    );

    return (
        <div className="space-y-10 animate-in fade-in duration-700">
            <div className="space-y-4">
                <button
                    onClick={() => window.location.href = '/dashboard'}
                    className="flex items-center gap-2 text-slate-400 hover:text-slate-600 group"
                >
                    <ArrowLeft size={16} className="group-hover:-translate-x-1" />
                    <span className="text-sm font-medium">Back to {userRole === 'TEACHER' ? 'Classrooms' : 'My Rooms'}</span>
                </button>
                <div className="flex items-end justify-between">
                    <div>
                        <h1 className="text-4xl font-bold text-slate-800">{room.name}</h1>
                        <p className="text-slate-500 italic mt-1">{room.description || "A quiet space for learning."}</p>
                    </div>
                    {userRole === 'TEACHER' && (
                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            onClick={() => setShowAssignmentForm(true)}
                            className="px-6 py-3 bg-peace-primary text-white rounded-2xl text-sm font-bold shadow-lg shadow-peace-primary/10 flex items-center gap-2"
                        >
                            <Plus size={18} />
                            Assign Task
                        </motion.button>
                    )}
                </div>
            </div>

            {/* Tab Navigation */}
            <div className="flex items-center gap-8 border-b border-slate-100">
                {userRole === 'TEACHER' && (
                    <button
                        onClick={() => setActiveTab('roster')}
                        className={`pb-4 text-sm font-bold uppercase tracking-widest transition-all relative ${activeTab === 'roster' ? 'text-peace-primary' : 'text-slate-400 hover:text-slate-600'}`}
                    >
                        Community
                        {activeTab === 'roster' && <motion.div layoutId="tab" className="absolute bottom-0 left-0 right-0 h-1 bg-peace-primary rounded-full" />}
                    </button>
                )}
                <button
                    onClick={() => setActiveTab('curriculum')}
                    className={`pb-4 text-sm font-bold uppercase tracking-widest transition-all relative ${activeTab === 'curriculum' ? 'text-peace-primary' : 'text-slate-400 hover:text-slate-600'}`}
                >
                    {userRole === 'TEACHER' ? 'Curriculum' : 'My Tasks'}
                    {activeTab === 'curriculum' && <motion.div layoutId="tab" className="absolute bottom-0 left-0 right-0 h-1 bg-peace-primary rounded-full" />}
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                {/* Main Content Area */}
                <div className="lg:col-span-2">
                    <AnimatePresence mode="wait">
                        {activeTab === 'roster' ? (
                            <motion.div
                                key="roster"
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 20 }}
                                className="space-y-6"
                            >
                                <div className="bg-white rounded-[32px] border border-slate-50 shadow-sm overflow-hidden min-h-[400px]">
                                    {students.length === 0 ? (
                                        <div className="flex flex-col items-center justify-center h-full p-20 text-center space-y-4">
                                            <Users size={48} className="text-slate-100" />
                                            <p className="text-slate-400 italic">No students have joined this space yet. Use the form to invite them.</p>
                                        </div>
                                    ) : (
                                        students.map(student => (
                                            <div key={student.id} className="p-6 flex items-center justify-between border-b border-slate-50 last:border-0 hover:bg-slate-50/50">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 font-bold">
                                                        {student.name.charAt(0)}
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-slate-700">{student.name}</p>
                                                        <p className="text-xs text-slate-400 italic">{student.email}</p>
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={() => handleRemove(student.id)}
                                                    className="p-2 text-slate-300 hover:text-red-400 hover:bg-red-50 rounded-xl"
                                                >
                                                    <X size={18} />
                                                </button>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </motion.div>
                        ) : (
                            <motion.div
                                key="curriculum"
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 20 }}
                                className="space-y-6"
                            >
                                <div className="bg-white rounded-[32px] border border-slate-50 shadow-sm overflow-hidden min-h-[400px]">
                                    {assignments.length === 0 ? (
                                        <div className="flex flex-col items-center justify-center h-full p-20 text-center space-y-4">
                                            <ClipboardList size={48} className="text-slate-100" />
                                            <p className="text-slate-400 italic">No assignments have been released yet. Share a task to begin.</p>
                                        </div>
                                    ) : (
                                        assignments.map(assignment => (
                                            <div
                                                key={assignment.id}
                                                className="w-full p-6 flex items-center justify-between border-b border-slate-50 last:border-0 hover:bg-slate-50/50 group"
                                            >
                                                <button
                                                    onClick={() => setSelectedAssignment(assignment)}
                                                    className="flex items-center gap-4 flex-1 text-left"
                                                >
                                                    <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-500 flex items-center justify-center font-bold">
                                                        <ClipboardList size={20} />
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-slate-700 group-hover:text-peace-primary transition-colors">{assignment.title}</p>
                                                        <p className="text-[10px] text-slate-400 uppercase tracking-widest">{assignment.submission_type} Submission</p>
                                                    </div>
                                                </button>
                                                <div className="flex items-center gap-3">
                                                    <span className="text-[10px] font-bold text-slate-400">Due {new Date(assignment.due_date).toLocaleDateString()}</span>
                                                    {userRole === 'TEACHER' && (
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleDeleteAssignment(assignment.id);
                                                            }}
                                                            className="p-2 text-slate-300 hover:text-red-400 hover:bg-red-50 rounded-xl transition-colors"
                                                        >
                                                            <Trash2 size={16} />
                                                        </button>
                                                    )}
                                                    <button
                                                        onClick={() => setSelectedAssignment(assignment)}
                                                        className="p-2 bg-slate-50 text-slate-400 rounded-xl group-hover:bg-peace-primary group-hover:text-white transition-all"
                                                    >
                                                        <ChevronRight size={16} />
                                                    </button>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Sidebar Actions - Teacher Only */}
                {userRole === 'TEACHER' && (
                    <div className="space-y-8">
                        {/* Add Student Form */}
                        <div className="p-8 bg-white rounded-[32px] border border-slate-50 shadow-sm space-y-6">
                            <div className="flex items-center gap-3">
                                <UserPlus size={18} className="text-peace-primary" />
                                <h3 className="text-lg font-bold text-slate-800">Add Student</h3>
                            </div>
                            <form onSubmit={handleEnroll} className="space-y-4">
                                <input
                                    type="email"
                                    placeholder="student@email.com"
                                    required
                                    value={enrollEmail}
                                    onChange={(e) => setEnrollEmail(e.target.value)}
                                    className="w-full px-5 py-4 bg-slate-50 border border-slate-100 focus:bg-white focus:border-peace-primary/30 text-sm"
                                />
                                <button
                                    disabled={enrolling}
                                    className="w-full py-4 bg-peace-primary text-white rounded-2xl text-sm font-bold shadow-lg shadow-peace-primary/10 flex items-center justify-center"
                                >
                                    {enrolling ? <Loader2 className="animate-spin" size={18} /> : "Invite to Sanctuary"}
                                </button>
                                <AnimatePresence>
                                    {error && (
                                        <motion.p
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{ opacity: 1, height: 'auto' }}
                                            exit={{ opacity: 0, height: 0 }}
                                            className="text-xs text-red-400 italic bg-red-50 p-3 rounded-xl border border-red-100"
                                        >
                                            {error}
                                        </motion.p>
                                    )}
                                </AnimatePresence>
                            </form>
                        </div>

                        {/* Quick Stats/Actions */}
                        <div className="p-8 bg-slate-900 rounded-[32px] text-white shadow-xl space-y-6">
                            <div className="flex items-center gap-3 opacity-60">
                                <ClipboardList size={18} />
                                <h3 className="text-sm font-bold uppercase tracking-wider">Assignments</h3>
                            </div>
                            <p className="text-sm font-light leading-relaxed opacity-80">
                                Ready to share some knowledge? Create a task for all students in this space.
                            </p>
                            <button
                                onClick={() => setShowAssignmentForm(true)}
                                className="w-full py-3 bg-white/10 hover:bg-white/20 rounded-2xl text-xs font-bold transition-colors"
                            >
                                Create Assignment
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <AnimatePresence>
                {showAssignmentForm && (
                    <AssignmentForm
                        roomId={room.id}
                        onClose={() => setShowAssignmentForm(false)}
                        onSuccess={() => {
                            fetchAssignments();
                            setActiveTab('curriculum');
                            setShowAssignmentForm(false);
                        }}
                    />
                )}
            </AnimatePresence>
        </div>
    );
};
