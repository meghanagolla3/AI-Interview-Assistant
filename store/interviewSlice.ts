import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { v4 as uuidv4 } from 'uuid';
import { InterviewState, InterviewSession, ChatMessage, Score } from '../types';

const initialState: InterviewState = {
  candidates: [],
  currentSessionId: null,
};

const createNewSession = (partialSession: Partial<InterviewSession> = {}): InterviewSession => ({
  id: uuidv4(),
  status: 'pending_resume',
  name: '',
  email: '',
  phone: '',
  resumeFileName: '',
  chatHistory: [],
  currentQuestionIndex: -1,
  scores: [],
  finalScore: null,
  summary: null,
  startTime: null,
  ...partialSession,
});

const interviewSlice = createSlice({
  name: 'interview',
  initialState,
  reducers: {
    startNewInterview: (state) => {
      const newSession = createNewSession();
      state.candidates.push(newSession);
      state.currentSessionId = newSession.id;
    },
    resumeInterview: (state, action: PayloadAction<string>) => {
        state.currentSessionId = action.payload;
    },
    updateProfile: (state, action: PayloadAction<{ id: string; profile: Partial<InterviewSession> }>) => {
      const session = state.candidates.find(c => c.id === action.payload.id);
      if (session) {
        Object.assign(session, action.payload.profile);
      }
    },
    addMessage: (state, action: PayloadAction<{ id: string; message: ChatMessage }>) => {
      const session = state.candidates.find(c => c.id === action.payload.id);
      if (session) {
        session.chatHistory.push(action.payload.message);
      }
    },
    setQuestionIndex: (state, action: PayloadAction<{ id: string; index: number }>) => {
        const session = state.candidates.find(c => c.id === action.payload.id);
        if (session) {
            session.currentQuestionIndex = action.payload.index;
        }
    },
    addScore: (state, action: PayloadAction<{ id: string; score: Score }>) => {
      const session = state.candidates.find(c => c.id === action.payload.id);
      if (session) {
        session.scores.push(action.payload.score);
      }
    },
    completeInterview: (state, action: PayloadAction<{ id: string; finalScore: number; summary: string }>) => {
      const session = state.candidates.find(c => c.id === action.payload.id);
      if (session) {
        session.status = 'completed';
        session.finalScore = action.payload.finalScore;
        session.summary = action.payload.summary;
      }
    },
    resetCurrentSession: (state) => {
        state.currentSessionId = null;
    },
    clearIntervieweeData: (state) => {
      // For demo purposes, allows clearing data. In a real app, this might be handled differently.
      state.candidates = [];
      state.currentSessionId = null;
    }
  },
});

export const {
  startNewInterview,
  resumeInterview,
  updateProfile,
  addMessage,
  setQuestionIndex,
  addScore,
  completeInterview,
  resetCurrentSession,
  clearIntervieweeData
} = interviewSlice.actions;

export default interviewSlice.reducer;
