#!/bin/bash

# Colors for terminal output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}╔════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   Chat Application Startup Script     ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════╝${NC}"
echo ""

# Check if MongoDB is running
echo -e "${YELLOW}Checking MongoDB...${NC}"
if pgrep -x "mongod" > /dev/null
then
    echo -e "${GREEN}✓ MongoDB is running${NC}"
else
    echo -e "${RED}✗ MongoDB is not running${NC}"
    echo -e "${YELLOW}  Please start MongoDB first:${NC}"
    echo -e "  mongod"
    exit 1
fi

# Check if Redis is running
echo -e "${YELLOW}Checking Redis...${NC}"
if pgrep -x "redis-server" > /dev/null
then
    echo -e "${GREEN}✓ Redis is running${NC}"
else
    echo -e "${RED}✗ Redis is not running${NC}"
    echo -e "${YELLOW}  Please start Redis first:${NC}"
    echo -e "  redis-server"
    exit 1
fi

echo ""
echo -e "${GREEN}All prerequisites met!${NC}"
echo ""

# Function to cleanup on exit
cleanup() {
    echo ""
    echo -e "${YELLOW}Shutting down servers...${NC}"
    kill $BACKEND_PID $FRONTEND_PID 2>/dev/null
    wait $BACKEND_PID $FRONTEND_PID 2>/dev/null
    echo -e "${GREEN}Servers stopped${NC}"
    exit 0
}

trap cleanup INT TERM

# Start backend server
echo -e "${BLUE}Starting Backend Server (NestJS)...${NC}"
npm run start:dev &
BACKEND_PID=$!
echo -e "${GREEN}✓ Backend started (PID: $BACKEND_PID)${NC}"
echo -e "  URL: http://localhost:3000"
echo -e "  API Docs: http://localhost:3000/api"

# Wait a bit for backend to initialize
sleep 3

# Start React frontend
echo ""
echo -e "${BLUE}Starting React Client (Next.js)...${NC}"
cd public/chat-client-site
npm run dev &
FRONTEND_PID=$!
cd ../..
echo -e "${GREEN}✓ React Client started (PID: $FRONTEND_PID)${NC}"
echo -e "  URL: http://localhost:3001"

echo ""
echo -e "${GREEN}╔════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║     All Services Running! 🚀           ║${NC}"
echo -e "${GREEN}╚════════════════════════════════════════╝${NC}"
echo ""
echo -e "Backend:      ${BLUE}http://localhost:3000${NC}"
echo -e "API Docs:     ${BLUE}http://localhost:3000/api${NC}"
echo -e "React Client: ${BLUE}http://localhost:3001${NC}"
echo ""
echo -e "${YELLOW}Press Ctrl+C to stop all servers${NC}"
echo ""

# Wait for processes
wait $BACKEND_PID $FRONTEND_PID
