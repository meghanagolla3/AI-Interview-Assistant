import React, { useState, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '../store/store';
import { Candidate, ChatMessage } from '../types';
import { UserIcon, BotIcon } from './icons';

const CandidateDetailModal: React.FC<{ candidate: Candidate; onClose: () => void }> = ({ candidate, onClose }) => {
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={onClose}>
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
                <div className="p-6 border-b">
                    <div className="flex justify-between items-start">
                        <div>
                            <h2 className="text-2xl font-bold text-gray-800">{candidate.name}</h2>
                            <p className="text-gray-500">{candidate.email} &bull; {candidate.phone}</p>
                        </div>
                        <button onClick={onClose} className="text-gray-400 hover:text-gray-600">&times;</button>
                    </div>
                    <div className="mt-4 flex items-center space-x-6">
                        <div>
                            <p className="text-sm text-gray-500">Final Score</p>
                            <p className="text-2xl font-bold text-primary-600">{candidate.finalScore}/100</p>
                        </div>
                        <div className="flex-1">
                            <p className="text-sm text-gray-500">AI Summary</p>
                            <p className="text-gray-700 italic">{candidate.summary}</p>
                        </div>
                    </div>
                </div>
                <div className="flex-grow p-6 overflow-y-auto bg-gray-50">
                    <h3 className="text-lg font-semibold mb-4 text-gray-700">Interview Transcript</h3>
                    <div className="space-y-4">
                        {candidate.chatHistory.filter(msg => msg.sender !== 'system').map((msg: ChatMessage, index: number) => (
                             <div key={index} className={`flex items-start gap-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                                {msg.sender === 'ai' && <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0"><BotIcon className="w-5 h-5 text-gray-600"/></div>}
                                <div className={`max-w-lg p-3 rounded-xl ${msg.sender === 'user' ? 'bg-primary-500 text-white' : 'bg-gray-200 text-gray-800'}`}>
                                    <p>{msg.text}</p>
                                </div>
                                {msg.sender === 'user' && <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0"><UserIcon className="w-5 h-5 text-gray-600"/></div>}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

const InterviewerDashboard: React.FC = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [sortBy, setSortBy] = useState<'name' | 'score'>('score');
    const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);

    const candidates = useSelector((state: RootState) =>
        state.interview.candidates.filter(c => c.status === 'completed')
    );

    const filteredAndSortedCandidates = useMemo(() => {
        return candidates
            .filter(c => c.name.toLowerCase().includes(searchTerm.toLowerCase()))
            .sort((a, b) => {
                if (sortBy === 'name') {
                    return a.name.localeCompare(b.name);
                }
                return (b.finalScore ?? 0) - (a.finalScore ?? 0);
            });
    }, [candidates, searchTerm, sortBy]);

    return (
        <div className="w-full max-w-6xl mx-auto p-4 md:p-8">
            <h1 className="text-4xl font-bold text-gray-800 mb-8">Interviewer Dashboard</h1>

            <div className="flex flex-col md:flex-row gap-4 mb-6">
                <input
                    type="text"
                    placeholder="Search by name..."
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="flex-grow px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
                <select
                    value={sortBy}
                    onChange={e => setSortBy(e.target.value as 'name' | 'score')}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white"
                >
                    <option value="score">Sort by Score</option>
                    <option value="name">Sort by Name</option>
                </select>
            </div>
            
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
                <div className="grid grid-cols-12 gap-4 p-4 font-bold text-left text-sm text-gray-500 border-b bg-gray-50">
                    <div className="col-span-3">Name</div>
                    <div className="col-span-3">Contact</div>
                    <div className="col-span-1 text-center">Score</div>
                    <div className="col-span-5">AI Summary</div>
                </div>

                {filteredAndSortedCandidates.length > 0 ? (
                    filteredAndSortedCandidates.map(candidate => (
                        <div
                            key={candidate.id}
                            className="grid grid-cols-12 gap-4 p-4 border-b items-center hover:bg-gray-50 cursor-pointer transition-colors"
                            onClick={() => setSelectedCandidate(candidate)}
                        >
                            <div className="col-span-3 font-semibold text-gray-800">{candidate.name}</div>
                            <div className="col-span-3 text-sm text-gray-600">
                                <p>{candidate.email}</p>
                                <p>{candidate.phone}</p>
                            </div>
                            <div className="col-span-1 text-center text-lg font-bold text-primary-600">{candidate.finalScore}</div>
                            <p className="col-span-5 text-sm text-gray-600 italic line-clamp-2">{candidate.summary}</p>
                        </div>
                    ))
                ) : (
                    <div className="p-8 text-center text-gray-500">
                        No completed interviews yet.
                    </div>
                )}
            </div>

            {selectedCandidate && (
                <CandidateDetailModal
                    candidate={selectedCandidate}
                    onClose={() => setSelectedCandidate(null)}
                />
            )}
        </div>
    );
};

export default InterviewerDashboard;
