export enum Difficulty {
  Easy = 'Easy',
  Medium = 'Medium',
  Hard = 'Hard',
}

export enum MessageSender {
  User = 'user',
  AI = 'ai',
  System = 'system',
}

export interface ChatMessage {
  sender: MessageSender;
  text: string;
  questionIndex?: number;
  evaluation?: {
    score: number;
    feedback: string;
  };
}

export interface InterviewConfig {
  difficulty: Difficulty;
  duration: number; // in seconds
}

export interface Score {
  questionIndex: number;
  score: number;
  feedback: string;
}

export interface InterviewSession {
  id: string;
  status: 'pending_resume' | 'pending_profile' | 'in_progress' | 'completed';
  name: string;
  email: string;
  phone: string;
  resumeFileName: string;
  chatHistory: ChatMessage[];
  currentQuestionIndex: number;
  scores: Score[];
  finalScore: number | null;
  summary: string | null;
  startTime: number | null;
}

export type Candidate = InterviewSession;

export interface InterviewState {
  candidates: Candidate[];
  currentSessionId: string | null;
}

export enum AppView {
  Interviewee = 'Interviewee',
  Interviewer = 'Interviewer',
}
