import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { BatchStatisticsRow, HistoricalApiFreqRow } from '../types';
import { generateBatchStatistics, generateHistoricalApiFreq } from '../utils/mockData';

interface BatchState {
  rows: BatchStatisticsRow[];
  historicalFreq: HistoricalApiFreqRow[];
}

const initialState: BatchState = {
  rows: generateBatchStatistics(),
  historicalFreq: generateHistoricalApiFreq(),
};

const batchSlice = createSlice({
  name: 'batch',
  initialState,
  reducers: {
    setRows(state, action: PayloadAction<BatchStatisticsRow[]>) {
      state.rows = action.payload;
    },
    setHistoricalFreq(state, action: PayloadAction<HistoricalApiFreqRow[]>) {
      state.historicalFreq = action.payload;
    },
    refreshData(state) {
      state.rows = generateBatchStatistics();
      state.historicalFreq = generateHistoricalApiFreq();
    },
  },
});

export const { setRows, setHistoricalFreq, refreshData } = batchSlice.actions;
export default batchSlice.reducer;
