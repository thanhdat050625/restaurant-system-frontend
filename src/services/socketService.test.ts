import { beforeEach, describe, expect, it, vi } from 'vitest';

interface MockSocketInstance {
  id: string;
  emit: ReturnType<typeof vi.fn>;
  on: ReturnType<typeof vi.fn>;
  off: ReturnType<typeof vi.fn>;
  removeAllListeners: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
  trigger: (event: string, ...args: unknown[]) => void;
}

const createdSockets: MockSocketInstance[] = [];

const createMockSocket = (id: string): MockSocketInstance => {
  const handlers = new Map<string, Set<(...args: unknown[]) => void>>();
  return {
    id,
    emit: vi.fn(),
    on: vi.fn((event: string, cb: (...args: unknown[]) => void) => {
      let set = handlers.get(event);
      if (!set) {
        set = new Set();
        handlers.set(event, set);
      }
      set.add(cb);
    }),
    off: vi.fn((event: string, cb?: (...args: unknown[]) => void) => {
      if (!cb) {
        handlers.delete(event);
        return;
      }
      handlers.get(event)?.delete(cb);
    }),
    removeAllListeners: vi.fn(() => {
      handlers.clear();
    }),
    disconnect: vi.fn(),
    trigger(event: string, ...args: unknown[]) {
      const set = handlers.get(event);
      if (!set) return;
      for (const cb of set) {
        cb(...args);
      }
    },
  };
};

const ioMock = vi.hoisted(() => vi.fn());

vi.mock('socket.io-client', () => ({
  io: ioMock,
}));

import { socketService } from './socketService';

describe('socketService', () => {
  beforeEach(() => {
    createdSockets.length = 0;
    ioMock.mockReset();
    ioMock.mockImplementation(() => {
      const instance = createMockSocket(`sock-${createdSockets.length + 1}`);
      createdSockets.push(instance);
      return instance;
    });
    socketService.disconnect();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  it('reuses socket for identical authKey and recreates socket when authKey changes', () => {
    const first = socketService.connect('user-1', 'tok-1');
    const same = socketService.connect('user-1', 'tok-1');
    expect(first).toBe(same);
    expect(ioMock).toHaveBeenCalledTimes(1);
    expect(ioMock).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        withCredentials: true,
        autoConnect: true,
        auth: { token: 'tok-1' },
      }),
    );

    const listener = vi.fn();
    socketService.on('table:locked', listener);

    const second = socketService.connect('user-2');
    expect(second).not.toBe(first);
    expect(createdSockets[0].removeAllListeners).toHaveBeenCalledTimes(1);
    expect(createdSockets[0].disconnect).toHaveBeenCalledTimes(1);
    expect(socketService.getSocket()).toBe(createdSockets[1]);

    createdSockets[1].trigger('table:locked', { tableId: 't-1' });
    expect(listener).toHaveBeenCalledWith({ tableId: 't-1' });

    socketService.off('table:locked', listener);
  });

  it('manages room reference counts and rejoins all active rooms on reconnect', () => {
    socketService.connect('staff-1');
    const sock = createdSockets[0];

    socketService.joinBranch('b-1');
    socketService.joinBranch('b-1');
    socketService.joinKitchen('b-1');
    socketService.joinTable('t-1');
    socketService.joinAdmin();

    expect(sock.emit).toHaveBeenCalledWith('branch:join', { branchId: 'b-1' });
    expect(sock.emit).toHaveBeenCalledTimes(4);

    sock.emit.mockClear();
    sock.trigger('connect');
    expect(sock.emit).toHaveBeenCalledWith('branch:join', { branchId: 'b-1' });
    expect(sock.emit).toHaveBeenCalledWith('kitchen:join', { branchId: 'b-1' });
    expect(sock.emit).toHaveBeenCalledWith('table:join', { tableId: 't-1' });
    expect(sock.emit).toHaveBeenCalledWith('admin:join');

    sock.trigger('disconnect', 'transport close');
    sock.trigger('connect_error', new Error('network down'));

    sock.emit.mockClear();
    socketService.leaveBranch('b-1');
    expect(sock.emit).not.toHaveBeenCalled();
    socketService.leaveBranch('b-1');
    expect(sock.emit).toHaveBeenCalledWith('branch:leave', { branchId: 'b-1' });

    socketService.leaveKitchen('b-1');
    socketService.leaveTable('t-1');
    socketService.leaveAdmin();
    expect(sock.emit).toHaveBeenCalledWith('kitchen:leave', { branchId: 'b-1' });
    expect(sock.emit).toHaveBeenCalledWith('table:leave', { tableId: 't-1' });
    expect(sock.emit).toHaveBeenCalledWith('admin:leave');
  });

  it('emits table lock/release, leaves rooms on disconnect, and unsubscribes handlers', () => {
    socketService.connect('user-1');
    const sock = createdSockets[0];

    const slot = { branchId: 'b-1', tableId: 't-1', date: '2026-12-20', time: '18:00' };
    socketService.lockTable({ ...slot, guestCount: 4 });
    socketService.releaseTable(slot);
    expect(sock.emit).toHaveBeenCalledWith('table:lock', { ...slot, guestCount: 4 });
    expect(sock.emit).toHaveBeenCalledWith('table:release', slot);

    const cb = vi.fn();
    socketService.on('custom:event', cb);
    socketService.on('custom:event', cb);
    sock.trigger('custom:event', 'payload');
    expect(cb).toHaveBeenCalledTimes(1);

    socketService.off('custom:event', cb);
    sock.trigger('custom:event', 'after-off');
    expect(cb).toHaveBeenCalledTimes(1);

    socketService.on('bulk:event', cb);
    socketService.off('bulk:event');
    expect(sock.off).toHaveBeenCalledWith('bulk:event');

    socketService.joinBranch('b-2');
    socketService.joinKitchen('b-2');
    socketService.joinTable('t-2');
    socketService.joinAdmin();

    socketService.disconnect();
    expect(sock.emit).toHaveBeenCalledWith('branch:leave', { branchId: 'b-2' });
    expect(sock.emit).toHaveBeenCalledWith('kitchen:leave', { branchId: 'b-2' });
    expect(sock.emit).toHaveBeenCalledWith('table:leave', { tableId: 't-2' });
    expect(sock.emit).toHaveBeenCalledWith('admin:leave');
    expect(sock.disconnect).toHaveBeenCalledTimes(1);
    expect(socketService.getSocket()).toBeNull();
  });
});
