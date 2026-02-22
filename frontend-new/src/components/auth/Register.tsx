import React, { useState } from 'react';
import { api } from '../../services/api';

interface RegisterProps {
    onSwitch: () => void;
}
// use server action 


export const Register: React.FC<RegisterProps> = ({ onSwitch }) => {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        phone_number: '',
        address: '',
        subject: '',
        role: 'TEACHER' as 'TEACHER' | 'STUDENT'
    });
    const [loading, setLoading] = useState(false);
    const [statusMsg, setStatusMsg] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setStatusMsg(null);

        const endpoint = formData.role === 'TEACHER' ? '/auth/register/teacher' : '/auth/register/student';

        try {
            const res = await api.post(endpoint, formData);
            if (res.ok) {
                setStatusMsg("Registration successful. Breathe in, and let's sign in.");
                setTimeout(onSwitch, 2000);
            } else {
                const data = await res.json();
                setStatusMsg(data.detail || "Something went wrong. Let's try once more.");
            }
        } catch (err) {
            setStatusMsg("The connection is quiet. Is the server running?");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-peace-bg">
            <div className="w-full max-w-md p-10 space-y-6 glass rounded-3xl animate-in fade-in duration-1000">
                <div className="text-center space-y-2">
                    <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Create Account</h1>
                    <p className="text-slate-500 font-light italic">Join our peaceful learning space.</p>
                </div>
                {/* form action handling  */}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="role-selector flex justify-center gap-4 py-2">
                        {(['TEACHER', 'STUDENT'] as const).map((r) => (
                            <label key={r} className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="radio"
                                    name="regRole"
                                    value={r}
                                    checked={formData.role === r}
                                    onChange={() => setFormData({ ...formData, role: r })}
                                    className="w-4 h-4 accent-peace-primary"
                                />
                                <span className={`text-sm ${formData.role === r ? 'opacity-100 font-medium' : 'opacity-40'}`}>
                                    {r.charAt(0).toUpperCase() + r.slice(1).toLowerCase()}
                                </span>
                            </label>
                        ))}
                    </div>

                    <div className="space-y-3">
                        <input
                            type="text"
                            placeholder="Full Name"
                            required
                            className="w-full px-5 py-3 bg-slate-50 border border-slate-100 focus:bg-white focus:border-peace-primary/30"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        />
                        <input
                            type="email"
                            placeholder="Email"
                            required
                            className="w-full px-5 py-3 bg-slate-50 border border-slate-100 focus:bg-white focus:border-peace-primary/30"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        />
                        <input
                            type="password"
                            placeholder="Password"
                            required
                            className="w-full px-5 py-3 bg-slate-50 border border-slate-100 focus:bg-white focus:border-peace-primary/30"
                            value={formData.password}
                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        />
                        {formData.role === 'TEACHER' && (
                            <input
                                type="text"
                                placeholder="Subject (Math, Science...)"
                                required
                                className="w-full px-5 py-3 bg-slate-50 border border-slate-100 focus:bg-white focus:border-peace-primary/30"
                                value={formData.subject}
                                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                            />
                        )}
                    </div>

                    <button
                        disabled={loading}
                        className={`w-full py-4 rounded-2xl bg-peace-primary text-white font-medium shadow-lg shadow-peace-primary/10 ${loading ? 'opacity-50' : 'opacity-100'}`}
                    >
                        {loading ? 'Creating...' : 'Register'}
                    </button>

                    {statusMsg && (
                        <p className="text-center text-sm text-slate-400 italic animate-in fade-in duration-700">
                            {statusMsg}
                        </p>
                    )}
                </form>

                <div className="pt-2 text-center">
                    <button onClick={onSwitch} className="text-xs text-slate-400 hover:text-slate-600 underline-offset-4 hover:underline">
                        Already have an account? Sign in.
                    </button>
                </div>
            </div>
        </div>
    );
};
