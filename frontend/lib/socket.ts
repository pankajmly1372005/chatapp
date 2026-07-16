import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;

export const connectSocket = (token: string): Socket => {
  socket = io(`${process.env.NEXT_PUBLIC_API_URL as string}`, {
    auth: {
      token,
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    },
    autoConnect: false,
  });

  return socket;
};

export const getSocket = (): Socket | null => socket;
