import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { WindowType, AnomalyThresholds } from '../types';

interface SystemState {
  selectedWindowType: WindowType;
  trapnetEnabled: boolean;
  autoFlagEnabled: boolean;
  anomalyThresholds: AnomalyThresholds;
  // UI panel state
  showSettingsPanel: boolean;
  showNotificationsPanel: boolean;
}

const initialState: SystemState = {
  selectedWindowType: 'hourly',
  trapnetEnabled: true,
  autoFlagEnabled: false,
  anomalyThresholds: {
    error_rate: 0.10,
    burst_score: 3.0,
    failed_auth_rate: 0.08,
    off_hours_ratio: 0.5,
    traffic_growth_rate: 0.25,
  },
  showSettingsPanel: false,
  showNotificationsPanel: false,
};

const systemSlice = createSlice({
  name: 'system',
  initialState,
  reducers: {
    setSelectedWindowType(state, action: PayloadAction<WindowType>) {
      state.selectedWindowType = action.payload;
    },
    toggleTrapnet(state) {
      state.trapnetEnabled = !state.trapnetEnabled;
    },
    toggleAutoFlag(state) {
      state.autoFlagEnabled = !state.autoFlagEnabled;
    },
    setAnomalyThresholds(state, action: PayloadAction<Partial<AnomalyThresholds>>) {
      state.anomalyThresholds = { ...state.anomalyThresholds, ...action.payload };
    },
    setShowSettingsPanel(state, action: PayloadAction<boolean>) {
      state.showSettingsPanel = action.payload;
      if (action.payload) state.showNotificationsPanel = false;
    },
    setShowNotificationsPanel(state, action: PayloadAction<boolean>) {
      state.showNotificationsPanel = action.payload;
      if (action.payload) state.showSettingsPanel = false;
    },
  },
});

export const {
  setSelectedWindowType,
  toggleTrapnet,
  toggleAutoFlag,
  setAnomalyThresholds,
  setShowSettingsPanel,
  setShowNotificationsPanel,
} = systemSlice.actions;

export default systemSlice.reducer;
