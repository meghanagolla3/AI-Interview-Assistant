import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../store/store';
import { updateProfile, addMessage } from '../store/interviewSlice';
import { parseResume } from '../services/geminiService';
import { MessageSender } from '../types';
import InterviewChat from './InterviewChat';
import { Spinner, UploadIcon } from './icons';

const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve((reader.result as string).split(',')[1]);
        reader.onerror = error => reject(error);
    });
};

const ResumeUpload: React.FC = () => {
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const dispatch = useDispatch();
    const currentSessionId = useSelector((state: RootState) => state.interview.currentSessionId);

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file && currentSessionId) {
            if (file.type !== 'application/pdf') {
                setError('Please upload a PDF file.');
                return;
            }
            setIsLoading(true);
            setError('');

            try {
                const base64 = await fileToBase64(file);
                dispatch(updateProfile({ id: currentSessionId, profile: { resumeFileName: file.name } }));
                dispatch(addMessage({ id: currentSessionId, message: { sender: MessageSender.System, text: `Uploaded resume: ${file.name}` }}));

                const profile = await parseResume(base64, file.type);
                dispatch(updateProfile({ id: currentSessionId, profile: { ...profile, status: 'pending_profile' } }));
            } catch (err) {
                console.error(err);
                setError('Failed to process resume. Please try again.');
            } finally {
                setIsLoading(false);
            }
        }
    };

    return (
        <div className="w-full max-w-lg mx-auto text-center p-8 bg-white rounded-2xl shadow-xl">
            <h2 className="text-3xl font-bold text-gray-800 mb-2">AI Interview Assistant</h2>
            <p className="text-gray-500 mb-8">Let's get started. Upload your resume to begin.</p>
            <label htmlFor="resume-upload" className="relative cursor-pointer flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-gray-300 rounded-lg hover:bg-gray-100 transition-colors">
                {isLoading ? (
                    <div className="flex flex-col items-center">
                        <Spinner className="w-10 h-10 text-primary-600 mb-3" />
                        <p className="text-gray-600 font-semibold">Analyzing your resume...</p>
                    </div>
                ) : (
                    <>
                        <UploadIcon className="w-10 h-10 text-gray-400 mb-3" />
                        <span className="text-primary-600 font-semibold">Click to upload</span>
                        <span className="text-gray-500 text-sm mt-1">PDF only, max 5MB</span>
                    </>
                )}
                <input id="resume-upload" type="file" className="sr-only" onChange={handleFileChange} accept=".pdf" disabled={isLoading} />
            </label>
            {error && <p className="mt-4 text-red-500">{error}</p>}
        </div>
    );
};

const ProfileCompletion: React.FC = () => {
    const dispatch = useDispatch();
    const currentSession = useSelector((state: RootState) => {
        const id = state.interview.currentSessionId;
        return state.interview.candidates.find(c => c.id === id);
    });

    const [profile, setProfile] = useState({ name: '', email: '', phone: '' });

    useEffect(() => {
        if (currentSession) {
            const allFieldsPresent = currentSession.name && currentSession.email && currentSession.phone;
            if (currentSession.status === 'pending_profile' && allFieldsPresent) {
                // Auto-progress to the interview if all details were extracted by the AI
                dispatch(updateProfile({
                    id: currentSession.id,
                    profile: { status: 'in_progress' }
                }));
                dispatch(addMessage({
                    id: currentSession.id,
                    message: { sender: MessageSender.System, text: 'Profile confirmed. Starting interview.' }
                }));
            } else {
                // Populate the form with any existing data for the user to complete/correct
                setProfile({
                    name: currentSession.name || '',
                    email: currentSession.email || '',
                    phone: currentSession.phone || '',
                });
            }
        }
    }, [currentSession, dispatch]);

    if (!currentSession) return null;

    const isAutoProceeding = currentSession.status === 'pending_profile' && currentSession.name && currentSession.email && currentSession.phone;

    if (isAutoProceeding) {
        return (
            <div className="w-full max-w-lg mx-auto text-center p-8 bg-white rounded-2xl shadow-xl">
                <Spinner className="w-10 h-10 text-primary-600 mx-auto" />
                <p className="mt-4 text-gray-600">Finalizing profile...</p>
            </div>
        );
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!currentSession) return;
        dispatch(updateProfile({
            id: currentSession.id,
            profile: { ...profile, status: 'in_progress' }
        }));
        dispatch(addMessage({
            id: currentSession.id,
            message: { sender: MessageSender.System, text: 'Profile complete. Starting interview.' }
        }));
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setProfile({ ...profile, [e.target.name]: e.target.value });
    };
    
    const isReady = profile.name && profile.email && profile.phone;

    return (
        <div className="w-full max-w-lg mx-auto p-8 bg-white rounded-2xl shadow-xl">
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Confirm Your Details</h2>
            <p className="text-gray-500 mb-6">Our AI extracted the following. Please fill in any missing fields to continue.</p>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label htmlFor="name" className="block text-sm font-medium text-gray-700">Full Name</label>
                    <input type="text" name="name" id="name" value={profile.name} onChange={handleChange} required className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm" />
                </div>
                <div>
                    <label htmlFor="email" className="block text-sm font-medium text-gray-700">Email Address</label>
                    <input type="email" name="email" id="email" value={profile.email} onChange={handleChange} required className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm" />
                </div>
                <div>
                    <label htmlFor="phone" className="block text-sm font-medium text-gray-700">Phone Number</label>
                    <input type="tel" name="phone" id="phone" value={profile.phone} onChange={handleChange} required className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm" />
                </div>
                <button type="submit" className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:bg-gray-400" disabled={!isReady}>
                    Start Interview
                </button>
            </form>
        </div>
    );
};

const IntervieweeView: React.FC = () => {
    const currentSession = useSelector((state: RootState) => {
        const id = state.interview.currentSessionId;
        return state.interview.candidates.find(c => c.id === id);
    });

    const renderContent = () => {
        if (!currentSession || currentSession.status === 'pending_resume') {
            return <ResumeUpload />;
        }
        
        if (currentSession.status === 'pending_profile') {
            return <ProfileCompletion />;
        }

        if (currentSession.status === 'in_progress' || currentSession.status === 'completed') {
            return <InterviewChat />;
        }

        // Fallback to the initial state if something is wrong
        return <ResumeUpload />;
    };

    return (
        <div className="flex-grow flex items-center justify-center p-4">
            {renderContent()}
        </div>
    );
};

export default IntervieweeView;