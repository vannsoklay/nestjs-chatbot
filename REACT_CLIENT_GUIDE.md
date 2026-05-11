# React Chat Client - Quick Start Guide

## Overview

Modern React-based chat client built with:
- **Next.js 16** - React framework with App Router
- **TypeScript** - Type-safe development
- **Tailwind CSS 4** - Utility-first styling
- **Socket.IO Client** - Real-time WebSocket communication

## Prerequisites

Before running the client, ensure:
1. ✅ Backend server is running on `http://localhost:3000`
2. ✅ MongoDB is running
3. ✅ Redis is running
4. ✅ Node.js 18+ is installed

## Installation

Navigate to the chat client directory:
```bash
cd public/chat-client-site
```

Install dependencies:
```bash
npm install
```

## Running the Client

### Development Mode
```bash
npm run dev
```
The client will start on: **http://localhost:3001**

### Production Build
```bash
# Build for production
npm run build

# Start production server
npm run start
```

## First Time Setup

### Step 1: Start Backend
In the root project directory:
```bash
# Make sure MongoDB and Redis are running
npm run start:dev
```

### Step 2: Start React Client
In a new terminal:
```bash
cd public/chat-client-site
npm run dev
```

### Step 3: Open Browser
Navigate to: **http://localhost:3001**

## Using the Application

### 1. Create Your Account
1. Click the **Register** tab
2. Enter:
   - Username (e.g., "johndoe")
   - Email (e.g., "john@example.com")
   - Password (minimum 6 characters)
3. Click **Register**
4. You'll be automatically logged in

### 2. Create a Room

#### For Group Chat:
1. Click **+ Create Room** button
2. Enter a room name (e.g., "Team Chat")
3. Select **Group** from dropdown
4. Leave member IDs empty (you can add later)
5. Click **Create**

#### For Private Chat (1-1):
1. Click **+ Create Room** button
2. Enter a room name (e.g., "Chat with Alice")
3. Select **Private (1-1)** from dropdown
4. Enter the other user's ID*
5. Click **Create**

*To get another user's ID:
- Have them login in a different browser/window
- Check the browser console after they login
- Look for: `Authenticated: { userId: "..." }`

### 3. Start Chatting
1. Click on a room from the left sidebar
2. Type your message in the input field
3. Press **Enter** or click the send button
4. See real-time updates as messages arrive

### 4. View Online Users
- Check the **right sidebar** to see who's online
- **Green dot** = online status
- Multi-device count shown if applicable

### 5. Typing Indicators
- Start typing to show typing indicator to others
- See when others are typing in the chat

### 6. Logout
Click the **Logout** button in the top-right corner

## Features

### ✅ Authentication
- Registration with username, email, password
- JWT-based authentication
- Persistent login (stored in localStorage)
- Secure logout

### ✅ Real-time Messaging
- Instant message delivery
- Typing indicators
- Message timestamps
- Own vs. other message styling

### ✅ Room Management
- Create unlimited rooms
- Private (1-1) and Group rooms
- Room list with last activity
- Active room highlighting

### ✅ Presence System
- Real-time online/offline status
- Online users count
- Multi-device support
- Live presence updates

### ✅ Modern UI
- Clean, responsive design
- 3-column layout
- Smooth animations
- Purple/pink gradient theme
- Mobile-friendly

## UI Layout

```
┌─────────────────────────────────────────────────────────────┐
│  Header: Chat App | Connected | Email | Logout              │
├──────────┬─────────────────────────────┬────────────────────┤
│          │                             │                    │
│  Rooms   │      Chat Messages          │   Online Users     │
│  List    │                             │                    │
│          │                             │   • User1 (2)      │
│  + Create│      [Messages Display]     │   • User2          │
│          │                             │   • User3          │
│  Room 1  │                             │                    │
│  Room 2  │                             │                    │
│  Room 3  │                             │                    │
│          │ ─────────────────────────── │                    │
│          │ [Type a message...] [Send]  │                    │
└──────────┴─────────────────────────────┴────────────────────┘
```

## Configuration

### Environment Variables
File: `.env.local`

```env
# Backend API URL
NEXT_PUBLIC_API_URL=http://localhost:3000

# WebSocket URL
NEXT_PUBLIC_SOCKET_URL=http://localhost:3000
```

### Change Server URLs
If your backend runs on a different port or domain:
1. Edit `.env.local`
2. Update the URLs
3. Restart the dev server

## Testing with Multiple Users

### Method 1: Multiple Browser Windows
1. Open **Regular browser** → Register User A
2. Open **Incognito window** → Register User B
3. Create a room from User A
4. Get User B's ID from console
5. User A creates private room with User B's ID
6. Both users can now chat

### Method 2: Different Browsers
1. Chrome → User A
2. Firefox → User B
3. Follow same steps as Method 1

## Troubleshooting

### ❌ Can't connect to backend
**Solution:**
- Ensure backend is running: `npm run start:dev`
- Check URL in `.env.local`
- Verify port 3000 is not blocked

### ❌ WebSocket not connecting
**Solution:**
- Check JWT token is valid
- Login again to refresh token
- Check browser console for errors
- Verify Socket.IO is running on backend

### ❌ Messages not appearing
**Solution:**
- Confirm you're in the correct room
- Check network tab for API errors
- Refresh the room list
- Try logging out and back in

### ❌ Styling looks broken
**Solution:**
- Restart dev server
- Clear browser cache
- Check Tailwind CSS is installed
- Run `npm install` again

### ❌ TypeScript errors
**Solution:**
- Run `npm install` to ensure all types are installed
- Check Node.js version (18+ required)
- Delete `.next` folder and rebuild

## Development

### Project Structure
```
chat-client-site/
├── app/
│   ├── layout.tsx       # Root layout + AuthProvider
│   ├── page.tsx         # Main chat page
│   └── globals.css      # Global styles
├── components/          # React components
├── contexts/            # React context providers
├── hooks/              # Custom React hooks
├── lib/                # Utilities and services
└── .env.local          # Environment config
```

### Key Files

**`app/page.tsx`**
- Main chat application page
- Manages all state (rooms, messages, typing)
- Integrates all components

**`contexts/AuthContext.tsx`**
- Authentication state management
- Login/Register/Logout functions
- Token persistence

**`hooks/useSocket.ts`**
- WebSocket connection management
- Socket event handlers
- Real-time communication

**`lib/api.ts`**
- REST API service
- HTTP request handling
- Token management

**`components/`**
- `AuthForm.tsx` - Login/Register UI
- `ChatHeader.tsx` - Top header bar
- `RoomList.tsx` - Sidebar with rooms
- `MessageList.tsx` - Chat messages display
- `MessageInput.tsx` - Message input field
- `OnlineUsers.tsx` - Online users sidebar

## API Endpoints Used

### Authentication
- `POST /auth/register` - Create account
- `POST /auth/login` - Login
- `POST /auth/logout` - Logout
- `GET /auth/profile` - Get profile

### Rooms
- `POST /rooms` - Create room
- `GET /rooms` - List user's rooms
- `GET /rooms/:id` - Get room details

### Messages
- `POST /rooms/:roomId/messages` - Send message
- `GET /rooms/:roomId/messages` - Get messages

## WebSocket Events

### Emitted (Client → Server)
- `auth` - Authenticate connection
- `room:create` - Create new room
- `room:join` - Join room
- `room:leave` - Leave room
- `message:send` - Send message
- `typing:start` - Start typing
- `typing:stop` - Stop typing

### Received (Server → Client)
- `auth:success` - Auth successful
- `presence:list` - Online users list
- `user:online` - User came online
- `user:offline` - User went offline
- `room:created` - Room created
- `room:joined` - Joined room
- `message:new` - New message
- `user:typing` - User typing
- `user:stopped-typing` - Stopped typing

## Performance Tips

1. **Pagination**: Messages load 50 at a time
2. **Lazy Loading**: Components load on demand
3. **Optimistic Updates**: UI updates before server confirmation
4. **Real-time Sync**: WebSocket for instant updates

## Customization

### Change Theme Colors
Edit colors in component files:
```tsx
// From purple to blue
className="bg-purple-600" 
// Change to
className="bg-blue-600"
```

### Modify Layout Sizes
In `app/page.tsx`:
```tsx
// Room list width
<div className="w-80"> // Change 80 to desired width

// Online users width
<div className="w-64"> // Change 64 to desired width
```

## Next Steps

1. ✅ Test with multiple users
2. ✅ Create different types of rooms
3. ✅ Experiment with typing indicators
4. ✅ Check online presence updates
5. ✅ Try the mobile responsive layout

## Support & Documentation

- **Backend Docs**: Check root `README.md`
- **WebSocket Events**: See `WEBSOCKET_EVENTS.md`
- **Room Features**: Read `ROOM_MESSAGING_FEATURES.md`
- **Client Docs**: Check `CHAT_CLIENT_README.md`

## Common Commands

```bash
# Install dependencies
npm install

# Run development server (port 3001)
npm run dev

# Build for production
npm run build

# Run production server
npm run start

# Lint code
npm run lint

# Clean build
rm -rf .next
npm run build
```

## Browser Support

- ✅ Chrome (latest)
- ✅ Firefox (latest)
- ✅ Safari (latest)
- ✅ Edge (latest)
- ✅ Mobile browsers

## License

MIT License - Free to use for learning and production.

---

**Happy Chatting! 🎉**

For issues or questions, check the main project documentation or backend logs.
