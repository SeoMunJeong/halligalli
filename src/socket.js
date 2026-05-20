import { io } from 'socket.io-client';

// In dev, VITE_SERVER_URL is empty → same origin (Vite proxy handles /socket.io)
// In production, set VITE_SERVER_URL to the backend URL (e.g. Railway)
const SERVER_URL = import.meta.env.VITE_SERVER_URL ?? '';

const socket = io(SERVER_URL, { autoConnect: false });

export default socket;
