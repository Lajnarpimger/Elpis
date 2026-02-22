import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ArrowLeft,
    Send,
    CheckCircle2,
    FileText,
    Calendar,
    Award,
    MessageSquare,
    Loader2,
    ShieldCheck
} from 'lucide-react';
import { api } from '../../services/api';

interface AssignmentDetailProps {
    assignmentId: number;
    onBack: () => void;
}

interface AssignmentRecipient {
    assignment_id: number;
    is_completed: boolean;
    submission_text: string | null;
    submitted_at: string | null;
    teacher_feedback: string | null;
    grade: string | null;
    graded_at: string | null;
    assignment: {
        title: string;
        description: string;
        due_date: string;
        submission_type: string;
        guideroom_id: number;
    };
}

export const AssignmentDetail: React.FC<AssignmentDetailProps> = ({ assignmentId, onBack }) => {
    const [task, setTask] = useState<AssignmentRecipient | null>(null);
    const [submissionText, setSubmissionText] = useState('');
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);

    useEffect(() => {
        const fetchTask = async () => {
            try {
                const res = await api.get('/assignments/my');
                if (res.ok) {
                    const allTasks: AssignmentRecipient[] = await res.json();
                    const found = allTasks.find(t => t.assignment_id === assignmentId);
                    if (found) {
                        setTask(found);
                        if (found.submission_text) setSubmissionText(found.submission_text);
                    }
                }
            } catch (err) {
                console.error("Failed to fetch task details", err);
            } finally {
                setLoading(false);
            }
        };
        fetchTask();
    }, [assignmentId]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        console.log(`[AssignmentDetail] Submitting assignment ${assignmentId}...`);
        try {
            const res = await api.patch(`/assignments/${assignmentId}/complete`, {
                submission_text: submissionText
            });
            if (res.ok) {
                console.log(`[AssignmentDetail] Submission successful for assignment ${assignmentId}`);
                setSuccess(true);
                // After brief success animation, go back cleanly (no full reload)
                setTimeout(() => {
                    onBack();
                }, 1500);
            } else {
                const errText = await res.text();
                console.error(`[AssignmentDetail] Submission failed. Status: ${res.status}`, errText);
            }
        } catch (err) {
            console.error('[AssignmentDetail] Submission error:', err);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return (
        <div className="h-96 flex items-center justify-center">
            <Loader2 className="animate-spin text-peace-primary" size={48} />
        </div>
    );

    if (!task) return (
        <div className="text-center py-20 space-y-4">
            <h2 className="text-2xl font-light text-slate-800">Task details missing.</h2>
            <button onClick={onBack} className="text-peace-primary underline">Go back</button>
        </div>
    );

    const isPastDue = new Date(task.assignment.due_date) < new Date();
    const isSubmitted = task.is_completed;

    return (
        <div className="max-w-4xl mx-auto space-y-12 animate-in fade-in duration-700">
            {/* Header */}
            <div className="space-y-6">
                <button
                    onClick={onBack}
                    className="flex items-center gap-2 text-slate-400 hover:text-slate-600 group"
                >
                    <ArrowLeft size={16} className="group-hover:-translate-x-1" />
                    <span className="text-sm font-medium">Back to Reminders</span>
                </button>

                <div className="flex items-start justify-between gap-6">
                    <div className="space-y-2">
                        <div className="flex items-center gap-3">
                            <span className="px-3 py-1 bg-indigo-50 text-indigo-500 rounded-lg text-[10px] font-bold uppercase tracking-widest">
                                {task.assignment.submission_type} Task
                            </span>
                            {isSubmitted && (
                                <span className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-[10px] font-bold uppercase tracking-widest flex items-center gap-1">
                                    <ShieldCheck size={12} /> Handed In
                                </span>
                            )}
                        </div>
                        <h1 className="text-4xl font-bold text-slate-800">{task.assignment.title}</h1>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
                {/* Main Content */}
                <div className="lg:col-span-2 space-y-10">
                    <section className="space-y-4">
                        <div className="flex items-center gap-2 text-slate-400">
                            <FileText size={18} />
                            <h3 className="text-sm font-bold uppercase tracking-wider">Instructions</h3>
                        </div>
                        <p className="text-lg text-slate-600 leading-relaxed font-light">
                            {task.assignment.description || "Take a deep breath and share your thoughts. There are no wrong answers in this space."}
                        </p>
                    </section>

                    {!isSubmitted ? (
                        <section className="space-y-6">
                            <div className="flex items-center gap-2 text-slate-400">
                                <Send size={18} />
                                <h3 className="text-sm font-bold uppercase tracking-wider">Your Response</h3>
                            </div>
                            {/* form sction handling  */}

                            <form onSubmit={handleSubmit} className="space-y-6">
                                <textarea
                                    value={submissionText}
                                    onChange={(e) => setSubmissionText(e.target.value)}
                                    placeholder="Begin your reflection here..."
                                    rows={8}
                                    required
                                    className="w-full p-8 bg-white border border-slate-100 rounded-[32px] focus:border-peace-primary/30 shadow-sm transition-all text-slate-700 leading-relaxed resize-none"
                                />
                                <button
                                    disabled={submitting || success}
                                    className={`w-full py-5 rounded-2xl font-bold text-sm shadow-xl transition-all flex items-center justify-center gap-2 ${success
                                        ? 'bg-emerald-500 text-white'
                                        : 'bg-peace-primary text-white shadow-peace-primary/20'
                                        }`}
                                >
                                    {submitting ? <Loader2 className="animate-spin" /> : (
                                        success ? <CheckCircle2 /> : <Send size={18} />
                                    )}
                                    <span>{success ? "Peacefully Submitted" : "Hand in your work"}</span>
                                </button>
                            </form>
                        </section>
                    ) : (
                        <section className="space-y-6">
                            <div className="flex items-center gap-2 text-slate-400">
                                <ShieldCheck size={18} />
                                <h3 className="text-sm font-bold uppercase tracking-wider">Your Received Submission</h3>
                            </div>
                            <div className="p-8 bg-slate-50 border border-slate-100 rounded-[32px] text-slate-500 italic leading-relaxed">
                                {task.submission_text}
                            </div>
                        </section>
                    )}
                </div>

                {/* Sidebar */}
                <div className="space-y-8">
                    <div className="p-8 bg-white rounded-[32px] border border-slate-50 shadow-sm space-y-6">
                        <div className="space-y-4">
                            <div className="flex items-center gap-3 text-slate-400">
                                <Calendar size={18} />
                                <span className="text-xs font-bold uppercase tracking-wider">Deadline</span>
                            </div>
                            <p className={`text-sm font-medium ${isPastDue && !isSubmitted ? 'text-red-400' : 'text-slate-600'}`}>
                                {new Date(task.assignment.due_date).toLocaleString([], {
                                    weekday: 'long',
                                    month: 'long',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                })}
                            </p>
                        </div>

                        {isSubmitted && (
                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="pt-6 border-t border-slate-50 space-y-4"
                            >
                                <div className="flex items-center gap-3 text-emerald-600">
                                    <Award size={18} />
                                    <span className="text-xs font-bold uppercase tracking-wider">Achievement</span>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-2xl font-bold text-emerald-600">
                                        {task.grade || "Awaiting Review"}
                                    </p>
                                    <p className="text-[10px] text-slate-400 italic">
                                        {task.graded_at ? `Graded on ${new Date(task.graded_at).toLocaleDateString()}` : "Your teacher will read this soon."}
                                    </p>
                                </div>

                                {task.teacher_feedback && (
                                    <div className="mt-4 p-4 bg-emerald-50/50 rounded-2xl space-y-2">
                                        <div className="flex items-center gap-2 text-emerald-700">
                                            <MessageSquare size={14} />
                                            <span className="text-[10px] font-bold uppercase tracking-widest">Feedback</span>
                                        </div>
                                        <p className="text-xs text-emerald-800 leading-relaxed italic">
                                            "{task.teacher_feedback}"
                                        </p>
                                    </div>
                                )}
                            </motion.div>
                        )}
                    </div>

                    <div className="p-8 bg-slate-900 rounded-[32px] text-white shadow-xl">
                        <p className="text-xs font-light leading-relaxed opacity-60 italic">
                            "Learning is a gentle journey, not a race. Take your time to reflect deeply."
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};
