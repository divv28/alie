import { configureStore } from '@reduxjs/toolkit';
import systemReducer from './systemSlice';
import batchReducer from './batchSlice';
import telemetryReducer from './telemetrySlice';
import ticketReducer from './ticketSlice';
import trapReducer from './trapSlice';

export const store = configureStore({
  reducer: {
    system: systemReducer,
    batch: batchReducer,
    telemetry: telemetryReducer,
    ticket: ticketReducer,
    trap: trapReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
