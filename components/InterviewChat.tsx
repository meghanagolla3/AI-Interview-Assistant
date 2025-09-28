import React, { useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../store/store';
import { addMessage, addScore, completeInterview, setQuestionIndex } from '../store/interviewSlice';
import { MessageSender, Difficulty } from '../types';
import { INTERVIEW_QUESTIONS_CONFIG, TOTAL_QUESTIONS } from '../constants';
import { generateQuestion, evaluateAnswer, generateFinalSummary } from '../services/geminiService';
import { BotIcon, ClockIcon, SendIcon, Spinner, UserIcon } from './icons';

const Timer: React.FC<{ duration: number; onTimeUp: () => void, isPaused: boolean }> = ({ duration, onTimeUp, isPaused }) => {
    const [timeLeft, setTimeLeft] = useState(duration);
    const progress = (timeLeft / duration) * 100;

    useEffect(() => {
        setTimeLeft(duration);
    }, [duration]);

    useEffect(() => {
        if (isPaused || timeLeft <= 0) return;

        const timerId = setTimeout(() => {
            setTimeLeft(timeLeft - 1);
        }, 1000);
        
        if (timeLeft === 1) {
             setTimeout(onTimeUp, 1000);
        }

        return () => clearTimeout(timerId);
    }, [timeLeft, onTimeUp, isPaused]);

    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;

    return (
        <div className="flex items-center space-x-2 text-sm font-mono text-gray-600">
            <ClockIcon className="w-5 h-5"/>
            <span>{String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}</span>
            <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all duration-500 ${progress > 20 ? 'bg-green-500' : 'bg-red-500'}`} 
                  style={{ width: `${progress}%` }}>
                </div>
            </div>
        </div>
    );
};

const InterviewChat: React.FC = () => {
    const dispatch = useDispatch();
    const [userInput, setUserInput] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const chatEndRef = useRef<HTMLDivElement>(null);

    const currentSession = useSelector((state: RootState) => {
        const id = state.interview.currentSessionId;
        return state.interview.candidates.find(c => c.id === id);
    });

    const isInterviewOver = currentSession?.status === 'completed';
    const currentQuestionConfig = currentSession ? INTERVIEW_QUESTIONS_CONFIG[currentSession.currentQuestionIndex] : null;

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [currentSession?.chatHistory]);

    useEffect(() => {
        if (currentSession && currentSession.status === 'in_progress' && currentSession.currentQuestionIndex === -1) {
            // Start of the interview, fetch the first question.
            fetchNextQuestion(0);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentSession?.status]);

    const fetchNextQuestion = async (index: number) => {
        if (!currentSession || index >= TOTAL_QUESTIONS) return;

        setIsSubmitting(true);
        const config = INTERVIEW_QUESTIONS_CONFIG[index];
        const questionText = await generateQuestion(config.difficulty);
        
        dispatch(setQuestionIndex({ id: currentSession.id, index: index }));
        dispatch(addMessage({ id: currentSession.id, message: {
            sender: MessageSender.AI,
            text: questionText,
            questionIndex: index
        }}));
        setIsSubmitting(false);
    };
    
    const handleFinalSummary = async () => {
        if (!currentSession) return;
        setIsSubmitting(true);
        dispatch(addMessage({ id: currentSession.id, message: {
            sender: MessageSender.System,
            text: "Interview complete! Generating your performance summary...",
        }}));

        const { finalScore, summary } = await generateFinalSummary(currentSession.scores, currentSession.chatHistory);

        dispatch(completeInterview({ id: currentSession.id, finalScore, summary }));
        dispatch(addMessage({ id: currentSession.id, message: {
            sender: MessageSender.System,
            text: `Final Score: ${finalScore}/100. ${summary}`,
        }}));
        setIsSubmitting(false);
    }
    
    const handleSubmit = async (answer: string) => {
        if (!currentSession || isSubmitting || isInterviewOver) return;

        setIsSubmitting(true);
        
        // Add user message
        dispatch(addMessage({ id: currentSession.id, message: {
            sender: MessageSender.User,
            text: answer,
            questionIndex: currentSession.currentQuestionIndex
        }}));
        setUserInput('');
        
        // Add thinking message
        dispatch(addMessage({ id: currentSession.id, message: {
            sender: MessageSender.System,
            text: 'Evaluating your answer...',
        }}));

        const currentQuestion = currentSession.chatHistory.slice().reverse().find(m => m.sender === MessageSender.AI)?.text || '';
        const evaluation = await evaluateAnswer(currentQuestion, answer);

        dispatch(addScore({ id: currentSession.id, score: {
            questionIndex: currentSession.currentQuestionIndex,
            ...evaluation
        }}));

        // Replace thinking message with evaluation
        dispatch(addMessage({ id: currentSession.id, message: {
            sender: MessageSender.AI,
            text: `Score: ${evaluation.score}/10. ${evaluation.feedback}`,
            evaluation: evaluation
        }}));
        
        const nextIndex = currentSession.currentQuestionIndex + 1;
        if (nextIndex < TOTAL_QUESTIONS) {
            fetchNextQuestion(nextIndex);
        } else {
            handleFinalSummary();
        }
    };
    
    if (!currentSession) {
        return <div className="p-4">Session not found.</div>;
    }

    return (
        <div className="w-full max-w-3xl h-[80vh] mx-auto bg-white rounded-2xl shadow-2xl flex flex-col">
            <div className="p-4 border-b flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-800">Your Interview</h2>
                {currentQuestionConfig && !isInterviewOver && (
                    <Timer
                        key={currentSession.currentQuestionIndex}
                        duration={currentQuestionConfig.duration}
                        onTimeUp={() => handleSubmit(userInput || "Time's up! No answer provided.")}
                        isPaused={isSubmitting || isInterviewOver}
                    />
                )}
            </div>
            <div className="flex-grow p-4 overflow-y-auto bg-gray-50">
                <div className="space-y-4">
                    {currentSession.chatHistory.map((msg, index) => (
                        <div key={index} className={`flex items-end gap-2 ${msg.sender === MessageSender.User ? 'justify-end' : 'justify-start'}`}>
                            {msg.sender !== MessageSender.User && msg.sender !== MessageSender.System && <BotIcon className="w-8 h-8 p-1.5 rounded-full bg-gray-200 text-gray-600"/>}
                            {msg.sender === MessageSender.System ? (
                                <div className="text-center w-full my-2">
                                    <p className="text-xs text-gray-500 italic px-4 py-1 bg-gray-200 rounded-full inline-block">{msg.text}</p>
                                </div>
                            ) : (
                                <div className={`max-w-md p-3 rounded-2xl ${
                                    msg.sender === MessageSender.User 
                                        ? 'bg-primary-600 text-white rounded-br-none'
                                        : 'bg-gray-200 text-gray-800 rounded-bl-none'
                                }`}>
                                    <p>{msg.text}</p>
                                </div>
                            )}
                            {msg.sender === MessageSender.User && <UserIcon className="w-8 h-8 p-1.5 rounded-full bg-gray-200 text-gray-600"/>}
                        </div>
                    ))}
                     {isSubmitting && (
                        <div className="flex items-end gap-2 justify-start">
                             <BotIcon className="w-8 h-8 p-1.5 rounded-full bg-gray-200 text-gray-600"/>
                             <div className="max-w-md p-3 rounded-2xl bg-gray-200 text-gray-800 rounded-bl-none">
                                <Spinner className="w-5 h-5"/>
                             </div>
                        </div>
                     )}
                    <div ref={chatEndRef} />
                </div>
            </div>
            <div className="p-4 border-t">
                {isInterviewOver ? (
                    <div className="text-center text-green-600 font-semibold p-3 bg-green-100 rounded-lg">
                        Congratulations! You have completed the interview.
                    </div>
                ) : (
                    <form onSubmit={(e) => { e.preventDefault(); handleSubmit(userInput); }} className="flex items-center space-x-2">
                        <input
                            type="text"
                            value={userInput}
                            onChange={(e) => setUserInput(e.target.value)}
                            placeholder={isSubmitting ? "Waiting for next question..." : "Type your answer here..."}
                            className="flex-grow px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-primary-500"
                            disabled={isSubmitting || isInterviewOver}
                        />
                        <button type="submit" className="p-3 bg-primary-600 text-white rounded-full hover:bg-primary-700 disabled:bg-gray-400" disabled={!userInput || isSubmitting}>
                            <SendIcon className="w-5 h-5"/>
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
};

export default InterviewChat;
