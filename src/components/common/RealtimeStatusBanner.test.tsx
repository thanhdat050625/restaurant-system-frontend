import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import RealtimeStatusBanner from './RealtimeStatusBanner';

const handlers = new Map<string, Set<(...args: unknown[]) => void>>();
let mockSocketConnected = true;

vi.mock('../../services/socketService', () => ({
  socketService: {
    getSocket: () => ({ connected: mockSocketConnected }),
    on: (event: string, cb: (...args: unknown[]) => void) => {
      let set = handlers.get(event);
      if (!set) {
        set = new Set();
        handlers.set(event, set);
      }
      set.add(cb);
    },
    off: (event: string, cb?: (...args: unknown[]) => void) => {
      if (cb) {
        handlers.get(event)?.delete(cb);
      } else {
        handlers.delete(event);
      }
    },
  },
}));

const emitSocketEvent = (event: string) => {
  handlers.get(event)?.forEach((cb) => cb());
};

describe('RealtimeStatusBanner', () => {
  beforeEach(() => {
    handlers.clear();
    mockSocketConnected = true;
  });

  it('stays hidden while connected and appears on disconnect, then hides on connect', () => {
    render(<RealtimeStatusBanner />);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    act(() => {
      mockSocketConnected = false;
      emitSocketEvent('disconnect');
    });

    expect(screen.getByRole('alert')).toHaveTextContent(/mất kết nối thời gian thực/i);

    act(() => {
      mockSocketConnected = true;
      emitSocketEvent('connect');
    });

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('appears on connect_error and hides on reconnect', () => {
    mockSocketConnected = false;
    render(<RealtimeStatusBanner />);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    act(() => {
      emitSocketEvent('connect_error');
    });

    expect(screen.getByRole('alert')).toHaveTextContent(/mất kết nối thời gian thực/i);

    act(() => {
      mockSocketConnected = true;
      emitSocketEvent('reconnect');
    });

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
