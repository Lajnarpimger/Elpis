import React, { useState } from 'react';
import { api } from '../../services/api';

interface LoginProps {
    onSwitch: () => void;
}


// use server action 

export const Login: React.FC<LoginProps> = ({ onSwitch }) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState<'TEACHER' | 'STUDENT'>('TEACHER');
    const [loading, setLoading] = useState(false);
    const [statusMsg, setStatusMsg] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setStatusMsg(null);

        const formData = new URLSearchParams();
        formData.append('username', email.toLowerCase().trim());
        formData.append('password', password);
        formData.append('role', role);

        try {
            const res = await api.login(formData);
            const data = await res.json();

            if (res.ok) {
                //  append token to the  cookies from server side 
                localStorage.setItem('token', data.access_token);
                localStorage.setItem('role', data.role);
                localStorage.setItem('email', email);
                window.location.href = '/dashboard';
            } else {
                setStatusMsg("That didn’t work — take a moment and try again.");
            }
        } catch (err) {
            setStatusMsg("The connection is quiet. Is the server running?");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-peace-bg">
            <div className="w-full max-w-md p-10 space-y-8 glass rounded-3xl animate-in fade-in slide-in-from-bottom-4 duration-1000">
                <div className="text-center space-y-2">
                    <h1 className="text-3xl font-bold text-slate-800 tracking-tight">
                        Virtual <span className="text-peace-primary">Guideroom</span>
                    </h1>
                    <p className="text-slate-500 font-light italic">Your learning sanctuary.</p>
                </div>
                {/* form action handling  */}
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="role-selector flex justify-center gap-4 py-2">
                        {(['TEACHER', 'STUDENT'] as const).map((r) => (
                            <label key={r} className="flex items-center gap-2 cursor-pointer group">
                                <input
                                    type="radio"
                                    name="role"
                                    value={r}
                                    checked={role === r}
                                    onChange={() => setRole(r)}
                                    className="w-4 h-4 accent-peace-primary transition-none"
                                />
                                <span className={`text-sm transition-opacity ${role === r ? 'opacity-100 font-medium' : 'opacity-40'}`}>
                                    {r.charAt(0) + r.slice(1).toLowerCase()}
                                </span>
                            </label>
                        ))}
                    </div>

                    <div className="space-y-4">
                        <input
                            type="email"
                            placeholder="Email"
                            required
                            className="w-full px-5 py-4 bg-slate-50 border border-slate-100 focus:bg-white focus:border-peace-primary/30 transition-colors"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                        <input
                            type="password"
                            placeholder="Password"
                            required
                            className="w-full px-5 py-4 bg-slate-50 border border-slate-100 focus:bg-white focus:border-peace-primary/30 transition-colors"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    </div>

                    <button
                        disabled={loading}
                        className={`w-full py-4 rounded-2xl bg-peace-primary text-white font-medium tracking-wide shadow-lg shadow-peace-primary/10 hover:shadow-peace-primary/20 active:scale-[0.98] ${loading ? 'opacity-50' : 'opacity-100'}`}
                    >
                        {loading ? 'Entering...' : 'Enter Sanctuary'}
                    </button>

                    {statusMsg && (
                        <p className="text-center text-sm text-slate-400 italic animate-in fade-in duration-700">
                            {statusMsg}
                        </p>
                    )}
                </form>

                <div className="pt-4 text-center">
                    <button
                        onClick={onSwitch}
                        className="text-xs text-slate-300 hover:text-slate-500 underline-offset-4 hover:underline"
                    >
                        New here? Let's get you set up.
                    </button>
                </div>
            </div>
        </div>
    );
};
