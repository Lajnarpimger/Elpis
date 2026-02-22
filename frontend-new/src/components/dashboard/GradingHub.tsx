import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ArrowLeft,
    CheckCircle2,
    MessageSquare,
    Award,
    User,
    Calendar,
    Search,
    ChevronRight,
    Loader2,
    ShieldCheck,
    FileText
} from 'lucide-react';
import { api } from '../../services/api';

interface GradingHubProps {
    assignmentId: number;
    assignmentTitle: string;
    onBack: () => void;
}

interface Submission {
    assignment_id: number;
    student_id: number;
    is_completed: boolean;
    submission_text: string | null;
    submitted_at: string | null;
    teacher_feedback: string | null;
    grade: string | null;
    graded_at: string | null;
    student: {
        name: string;
        email: string;
    };
}

export const GradingHub: React.FC<GradingHubProps> = ({ assignmentId, assignmentTitle, onBack }) => {
    const [submissions, setSubmissions] = useState<Submission[]>([]);
    const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
    const [grade, setGrade] = useState('');
    const [feedback, setFeedback] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    const fetchSubmissions = async () => {
        try {
            const res = await api.get(`/assignments/${assignmentId}/submissions`);
            if (res.ok) setSubmissions(await res.json());
        } catch (err) {
            console.error("Failed to fetch submissions", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSubmissions();
    }, [assignmentId]);

    const handleSaveGrade = async () => {
        if (!selectedSubmission) return;
        setSaving(true);
        try {
            const res = await api.patch(`/assignments/${assignmentId}/grade/${selectedSubmission.student_id}`, {
                grade: grade,
                teacher_feedback: feedback
            });
            if (res.ok) {
                await fetchSubmissions();
                setSelectedSubmission(null);
                setGrade('');
                setFeedback('');
            }
        } catch (err) {
            console.error("Failed to save grade", err);
        } finally {
            setSaving(false);
        }
    };

    const filteredSubmissions = submissions.filter(s =>
        s.student.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const pendingCount = submissions.filter(s => s.is_completed && !s.graded_at).length;

    if (loading) return (
        <div className="h-96 flex items-center justify-center">
            <Loader2 className="animate-spin text-peace-primary" size={48} />
        </div>
    );

    return (
        <div className="space-y-10 animate-in fade-in duration-700">
            {/* Header */}
            <div className="flex items-start justify-between">
                <div className="space-y-4">
                    <button
                        onClick={onBack}
                        className="flex items-center gap-2 text-slate-400 hover:text-slate-600 group"
                    >
                        <ArrowLeft size={16} className="group-hover:-translate-x-1" />
                        <span className="text-sm font-medium">Back to Guideroom</span>
                    </button>
                    <div>
                        <h1 className="text-3xl font-bold text-slate-800">{assignmentTitle}</h1>
                        <p className="text-slate-500 font-light italic">Reviewing reflections from your students.</p>
                    </div>
                </div>

                <div className="p-4 bg-peace-primary/5 rounded-2xl border border-peace-primary/10">
                    <div className="text-[10px] font-bold text-peace-primary uppercase tracking-widest">Pending Review</div>
                    <div className="text-2xl font-bold text-peace-primary">{pendingCount} / {submissions.length}</div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                {/* List */}
                <div className="lg:col-span-5 space-y-6">
                    <div className="relative">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input
                            type="text"
                            placeholder="Find a student..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-12 pr-6 py-4 bg-white border border-slate-100 rounded-2xl focus:border-peace-primary/30 shadow-sm"
                        />
                    </div>

                    <div className="bg-white rounded-[32px] border border-slate-50 shadow-sm overflow-hidden">
                        {filteredSubmissions.length === 0 ? (
                            <div className="p-12 text-center text-slate-400 italic">No submissions found.</div>
                        ) : (
                            filteredSubmissions.map((s) => (
                                <button
                                    key={s.student_id}
                                    onClick={() => {
                                        setSelectedSubmission(s);
                                        setGrade(s.grade || '');
                                        setFeedback(s.teacher_feedback || '');
                                    }}
                                    className={`w-full p-6 flex items-center justify-between border-b border-slate-50 last:border-0 transition-all hover:bg-slate-50 ${selectedSubmission?.student_id === s.student_id ? 'bg-peace-primary/5' : ''}`}
                                >
                                    <div className="flex items-center gap-4 text-left">
                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.graded_at ? 'bg-emerald-50 text-emerald-600' : s.is_completed ? 'bg-amber-50 text-amber-600' : 'bg-slate-50 text-slate-400'}`}>
                                            {s.graded_at ? <ShieldCheck size={20} /> : <User size={20} />}
                                        </div>
                                        <div>
                                            <p className="font-bold text-slate-700 text-sm">{s.student.name}</p>
                                            <p className="text-[10px] text-slate-400 uppercase tracking-widest">
                                                {s.graded_at ? `Graded: ${s.grade}` : s.is_completed ? 'Awaiting Review' : 'Missing'}
                                            </p>
                                        </div>
                                    </div>
                                    <ChevronRight size={16} className="text-slate-300" />
                                </button>
                            ))
                        )}
                    </div>
                </div>

                {/* Detail/Grade Panel */}
                <div className="lg:col-span-7">
                    <AnimatePresence mode="wait">
                        {!selectedSubmission ? (
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="h-full flex flex-col items-center justify-center p-12 bg-slate-50/50 border border-dashed border-slate-200 rounded-[40px] text-center space-y-4"
                            >
                                <div className="p-6 bg-white rounded-3xl shadow-sm">
                                    <Award size={48} className="text-slate-200" />
                                </div>
                                <div className="space-y-1">
                                    <h3 className="font-bold text-slate-600">Select a submission</h3>
                                    <p className="text-sm text-slate-400 italic">Select a student from the list to start grading.</p>
                                </div>
                            </motion.div>
                        ) : (
                            <motion.div
                                key={selectedSubmission.student_id}
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                className="space-y-8 bg-white p-10 rounded-[40px] border border-slate-100 shadow-xl"
                            >
                                <div className="flex items-center justify-between">
                                    <div className="space-y-1">
                                        <h3 className="text-2xl font-bold text-slate-800">{selectedSubmission.student.name}</h3>
                                        <p className="text-xs text-slate-400 font-medium uppercase tracking-widest">{selectedSubmission.student.email}</p>
                                    </div>
                                    <div className="p-3 bg-indigo-50 text-indigo-500 rounded-2xl">
                                        <MessageSquare size={24} />
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <div className="flex items-center gap-2 text-slate-400">
                                        <FileText size={16} className="text-peace-primary" />
                                        <span className="text-[10px] font-bold uppercase tracking-widest">Student Reflection</span>
                                    </div>
                                    <div className="p-8 bg-slate-50 rounded-3xl text-slate-600 leading-relaxed italic text-lg shadow-inner min-h-[150px]">
                                        {selectedSubmission.submission_text || "No text content provided."}
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-6">
                                    <div className="space-y-3">
                                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Final Grade</label>
                                        <input
                                            type="text"
                                            value={grade}
                                            onChange={(e) => setGrade(e.target.value)}
                                            placeholder="Ex: Excellent, A+, 95/100"
                                            className="w-full p-4 bg-slate-50 border border-transparent focus:border-peace-primary/20 focus:bg-white rounded-2xl transition-all font-bold text-slate-700"
                                        />
                                    </div>
                                    <div className="space-y-3">
                                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Teacher Feedback</label>
                                        <textarea
                                            rows={3}
                                            value={feedback}
                                            onChange={(e) => setFeedback(e.target.value)}
                                            placeholder="Share some words of encouragement..."
                                            className="w-full p-4 bg-slate-50 border border-transparent focus:border-peace-primary/20 focus:bg-white rounded-2xl transition-all text-sm text-slate-600 resize-none"
                                        />
                                    </div>
                                </div>

                                <button
                                    onClick={handleSaveGrade}
                                    disabled={saving || !grade}
                                    className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold text-sm shadow-xl shadow-slate-900/10 hover:-translate-y-1 transition-all disabled:opacity-50 disabled:translate-y-0"
                                >
                                    {saving ? <Loader2 className="animate-spin inline mr-2" /> : <ShieldCheck className="inline mr-2" />}
                                    Release Grade & Feedback
                                </button>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
};
