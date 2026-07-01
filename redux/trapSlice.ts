import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { TrapDeployment, BannedIP, ForensicPayload } from '../types';
import { SEED_TRAPS, SEED_BANS, SEED_FORENSICS } from '../utils/mockData';

interface TrapState {
  deployments: TrapDeployment[];
  bannedIPs: BannedIP[];
  forensicPayloads: ForensicPayload[];
  forensicIntervalId: number | null;
}

const initialState: TrapState = {
  deployments: SEED_TRAPS,
  bannedIPs: SEED_BANS,
  forensicPayloads: SEED_FORENSICS,
  forensicIntervalId: null,
};

const trapSlice = createSlice({
  name: 'trap',
  initialState,
  reducers: {
    deployTrap(state, action: PayloadAction<{ path: string; type: TrapDeployment['type'] }>) {
      const id = `TRP-${String(state.deployments.length + 1).padStart(3, '0')}`;
      const now = new Date().toISOString();
      state.deployments.push({
        id,
        path: action.payload.path,
        type: action.payload.type,
        status: 'ACTIVE',
        deployed_at: now,
        deployedAt: now,
      });
    },
    addBan(state, action: PayloadAction<BannedIP>) {
      state.bannedIPs = [action.payload, ...state.bannedIPs];
    },
    addForensicPayload(state, action: PayloadAction<ForensicPayload>) {
      state.forensicPayloads = [action.payload, ...state.forensicPayloads];
    },
    setForensicIntervalId(state, action: PayloadAction<number | null>) {
      state.forensicIntervalId = action.payload;
    },
  },
});

export const {
  deployTrap,
  addBan,
  addForensicPayload,
  setForensicIntervalId,
} = trapSlice.actions;

export default trapSlice.reducer;
