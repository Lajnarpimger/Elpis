import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ClipboardList,
    Calendar,
    Type,
    FileText,
    Send,
    X,
    Loader2
} from 'lucide-react';
import { api } from '../../services/api';

interface AssignmentFormProps {
    roomId: number;
    onClose: () => void;
    onSuccess: () => void;
}

export const AssignmentForm: React.FC<AssignmentFormProps> = ({ roomId, onClose, onSuccess }) => {
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [dueDate, setDueDate] = useState('');
    const [subType, setSubType] = useState<'ONLINE' | 'PHYSICAL'>('ONLINE');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const res = await api.post('/assignments/create', {
                title,
                description: description || null,
                due_date: new Date(dueDate).toISOString(),
                submission_type: subType,
                guideroom_id: roomId,
                recipient_ids: [] // Send to all by default
            });

            if (res.ok) {
                onSuccess();
                onClose();
            } else {
                const data = await res.json();
                setError(data.detail || "Something went wrong.");
            }
        } catch (err) {
            setError("Connection failed.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-sm"
        >
            <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                className="w-full max-w-xl bg-white rounded-[40px] shadow-2xl overflow-hidden"
            >
                <div className="p-8 border-b border-slate-50 flex items-center justify-between bg-slate-50/50">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-peace-primary/10 text-peace-primary rounded-xl">
                            <ClipboardList size={20} />
                        </div>
                        <h2 className="text-xl font-bold text-slate-800">Assign a New Task</h2>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                        <X size={20} className="text-slate-400" />
                    </button>
                </div>
                {/* form sction handling  */}

                <form onSubmit={handleSubmit} className="p-10 space-y-8">
                    <div className="space-y-6">
                        <div className="space-y-2">
                            <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                                <Type size={14} /> Task Title
                            </label>
                            <input
                                required
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="e.g. Weekly Reflection"
                                className="w-full px-5 py-4 bg-slate-50 border border-slate-100 focus:bg-white focus:border-peace-primary/30 transition-all text-lg font-medium"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                                <FileText size={14} /> Description (Optional)
                            </label>
                            <textarea
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Provide some gentle guidance..."
                                rows={3}
                                className="w-full px-5 py-4 bg-slate-50 border border-slate-100 focus:bg-white focus:border-peace-primary/30 transition-all resize-none"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                                    <Calendar size={14} /> Due By
                                </label>
                                <input
                                    required
                                    type="datetime-local"
                                    value={dueDate}
                                    onChange={(e) => setDueDate(e.target.value)}
                                    className="w-full px-5 py-4 bg-slate-50 border border-slate-100 focus:bg-white focus:border-peace-primary/30 transition-all"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                                    Submission Type
                                </label>
                                <div className="flex bg-slate-50 p-1 rounded-2xl border border-slate-100">
                                    <button
                                        type="button"
                                        onClick={() => setSubType('ONLINE')}
                                        className={`flex-1 py-3 text-xs font-bold rounded-xl transition-all ${subType === 'ONLINE' ? 'bg-white shadow-sm text-peace-primary' : 'text-slate-400'}`}
                                    >
                                        Online
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setSubType('PHYSICAL')}
                                        className={`flex-1 py-3 text-xs font-bold rounded-xl transition-all ${subType === 'PHYSICAL' ? 'bg-white shadow-sm text-peace-primary' : 'text-slate-400'}`}
                                    >
                                        Physical
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {error && (
                        <p className="text-sm text-red-400 italic bg-red-50 p-4 rounded-2xl border border-red-100">
                            {error}
                        </p>
                    )}

                    <div className="flex gap-4 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 py-4 text-sm font-bold text-slate-500 hover:bg-slate-50 rounded-2xl transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            disabled={loading}
                            className="flex-[2] py-4 bg-peace-primary text-white rounded-2xl text-sm font-bold shadow-lg shadow-peace-primary/20 flex items-center justify-center gap-2"
                        >
                            {loading ? <Loader2 className="animate-spin" size={20} /> : (
                                <>
                                    <Send size={18} />
                                    <span>Release Task</span>
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </motion.div>
        </motion.div>
    );
};
