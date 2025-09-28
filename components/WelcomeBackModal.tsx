import React from 'react';

interface WelcomeBackModalProps {
    candidateName: string;
    onContinue: () => void;
    onStartNew: () => void;
}

const WelcomeBackModal: React.FC<WelcomeBackModalProps> = ({ candidateName, onContinue, onStartNew }) => {
    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
                <h2 className="text-2xl font-bold text-gray-800 mb-2">Welcome Back, {candidateName}!</h2>
                <p className="text-gray-600 mb-6">You have an interview in progress. Would you like to continue where you left off?</p>
                <div className="flex flex-col sm:flex-row gap-4">
                    <button
                        onClick={onContinue}
                        className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                    >
                        Continue Interview
                    </button>
                    <button
                        onClick={onStartNew}
                        className="w-full flex justify-center py-3 px-4 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                    >
                        Start New
                    </button>
                </div>
            </div>
        </div>
    );
};

export default WelcomeBackModal;
