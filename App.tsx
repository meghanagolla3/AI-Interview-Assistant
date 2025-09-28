import React, { useState, useEffect } from 'react';
import { Provider, useSelector, useDispatch } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { store, persistor, RootState } from './store/store';
import { AppView } from './types';
import IntervieweeView from './components/IntervieweeView';
import InterviewerDashboard from './components/InterviewerDashboard';
import WelcomeBackModal from './components/WelcomeBackModal';
import { startNewInterview, resumeInterview, clearIntervieweeData } from './store/interviewSlice';

const AppContent: React.FC = () => {
    const [view, setView] = useState<AppView>(AppView.Interviewee);
    const [showWelcomeModal, setShowWelcomeModal] = useState(false);
    const dispatch = useDispatch();

    const inProgressSession = useSelector((state: RootState) => 
        state.interview.candidates.find(c => c.status === 'in_progress' || c.status === 'pending_profile')
    );

    useEffect(() => {
        if (inProgressSession) {
            setShowWelcomeModal(true);
        } else {
             dispatch(startNewInterview());
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []); // Run only once on initial load

    const handleContinue = () => {
        if(inProgressSession) {
            dispatch(resumeInterview(inProgressSession.id));
        }
        setShowWelcomeModal(false);
    };

    const handleStartNew = () => {
        dispatch(startNewInterview());
        setShowWelcomeModal(false);
    };

    const TabButton: React.FC<{ targetView: AppView, children: React.ReactNode }> = ({ targetView, children }) => (
        <button
            onClick={() => setView(targetView)}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                view === targetView ? 'bg-primary-600 text-white' : 'text-gray-600 hover:bg-primary-100'
            }`}
        >
            {children}
        </button>
    );
    
    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-200 flex flex-col">
            {showWelcomeModal && inProgressSession && (
                <WelcomeBackModal 
                    candidateName={inProgressSession.name || 'Candidate'}
                    onContinue={handleContinue}
                    onStartNew={handleStartNew}
                />
            )}
            <header className="bg-white shadow-sm">
                <nav className="container mx-auto px-4 py-3 flex justify-between items-center">
                    <h1 className="text-xl font-bold text-primary-600">AI Interview Assistant</h1>
                    <div className="flex items-center space-x-2 p-1 bg-gray-100 rounded-lg">
                        <TabButton targetView={AppView.Interviewee}>Interviewee</TabButton>
                        <TabButton targetView={AppView.Interviewer}>Interviewer</TabButton>
                    </div>
                </nav>
            </header>
            <main className="flex-grow flex flex-col">
                {view === AppView.Interviewee ? <IntervieweeView /> : <InterviewerDashboard />}
            </main>
            <footer className="text-center py-4 text-xs text-gray-400">
                <p>AI Interview Assistant</p>
                <button onClick={() => { if(window.confirm('Are you sure? This will clear all data.')) dispatch(clearIntervieweeData()) }} className="underline mt-1">Reset All Data</button>
            </footer>
        </div>
    );
};


const App: React.FC = () => {
    return (
        <Provider store={store}>
            <PersistGate loading={null} persistor={persistor}>
                <AppContent />
            </PersistGate>
        </Provider>
    );
};

export default App;
