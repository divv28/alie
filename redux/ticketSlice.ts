import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Ticket, TicketStatus } from '../types';
import { generateSeedTickets } from '../utils/mockData';

interface TicketState {
  tickets: Ticket[];
}

const initialState: TicketState = {
  tickets: generateSeedTickets(),
};

const ticketSlice = createSlice({
  name: 'ticket',
  initialState,
  reducers: {
    addTicket(state, action: PayloadAction<Ticket>) {
      state.tickets = [action.payload, ...state.tickets];
    },
    resolveTicket(state, action: PayloadAction<string>) {
      const ticket = state.tickets.find(t => t.id === action.payload);
      if (ticket) {
        ticket.status = 'Resolved';
        ticket.resolved_at = new Date().toISOString();
      }
    },
    setTicketStatus(state, action: PayloadAction<{ id: string; status: TicketStatus }>) {
      const ticket = state.tickets.find(t => t.id === action.payload.id);
      if (ticket) {
        ticket.status = action.payload.status;
        if (action.payload.status === 'Resolved') {
          ticket.resolved_at = new Date().toISOString();
        }
      }
    },
  },
});

export const { addTicket, resolveTicket, setTicketStatus } = ticketSlice.actions;
export default ticketSlice.reducer;
