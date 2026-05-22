import { io } from 'socket.io-client';

// Connect to the Flask server
export const socket = io('/', {
  transports: ['websocket', 'polling'],
  reconnectionAttempts: 5,
});

socket.on('connect', () => {
  console.log('Connected to WebSocket');
});

socket.on('disconnect', () => {
  console.log('Disconnected from WebSocket');
});
