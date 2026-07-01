import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { RawTelemetryRow } from '../types';
import { generateRawTelemetry } from '../utils/mockData';

interface TelemetryState {
  rows: RawTelemetryRow[];
}

const initialState: TelemetryState = {
  rows: generateRawTelemetry(),
};

const telemetrySlice = createSlice({
  name: 'telemetry',
  initialState,
  reducers: {
    setRows(state, action: PayloadAction<RawTelemetryRow[]>) {
      state.rows = action.payload;
    },
    refreshTelemetry(state) {
      state.rows = generateRawTelemetry();
    },
  },
});

export const { setRows: setTelemetryRows, refreshTelemetry } = telemetrySlice.actions;
export default telemetrySlice.reducer;
