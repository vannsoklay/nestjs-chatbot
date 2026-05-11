# API Response Format

This project uses a standardized response format for all API endpoints.

## Success Response Format

All successful API responses follow this format:

```json
{
  "status": true,
  "data": {} or [],
  "message": "Success"
}
```

### Example Responses

**Single Object:**
```json
{
  "status": true,
  "data": {
    "id": "123",
    "name": "John Doe",
    "email": "john@example.com"
  },
  "message": "Success"
}
```

**Array:**
```json
{
  "status": true,
  "data": [
    { "id": "1", "name": "Item 1" },
    { "id": "2", "name": "Item 2" }
  ],
  "message": "Success"
}
```

## Error Response Format

All error responses follow this format:

```json
{
  "status": false,
  "message": "Error message"
}
```

### Example Error Responses

**Not Found (404):**
```json
{
  "status": false,
  "message": "User not found"
}
```

**Validation Error (400):**
```json
{
  "status": false,
  "message": "email must be an email, password must be longer than or equal to 6 characters"
}
```

**Unauthorized (401):**
```json
{
  "status": false,
  "message": "Invalid credentials"
}
```

**Forbidden (403):**
```json
{
  "status": false,
  "message": "User is not a member of this room"
}
```

**Conflict (409):**
```json
{
  "status": false,
  "message": "Email already exists"
}
```

## Custom Success Messages

You can customize the success message using the `@ResponseMessage()` decorator:

```typescript
import { ResponseMessage } from '../common/decorators/response-message.decorator';

@Get()
@ResponseMessage('Users retrieved successfully')
async getUsers() {
  return this.usersService.findAll();
}
```

This will return:
```json
{
  "status": true,
  "data": [...],
  "message": "Users retrieved successfully"
}
```

## Implementation Details

### Response Interceptor
- Located at: `src/common/interceptors/response.interceptor.ts`
- Automatically wraps all successful responses
- Applies globally to all endpoints

### Exception Filter
- Located at: `src/common/filters/all-exceptions.filter.ts`
- Catches all exceptions and formats them
- Handles validation errors, HTTP exceptions, and general errors
- Applies globally to all endpoints

### Usage in Controllers

No special code needed in controllers - the response format is applied automatically:

```typescript
@Get(':id')
async getUser(@Param('id') id: string) {
  return this.usersService.findById(id);
  // Automatically wrapped in { status: true, data: {...}, message: "Success" }
}

@Post()
async createUser(@Body() dto: CreateUserDto) {
  const user = await this.usersService.create(dto);
  if (!user) {
    throw new BadRequestException('Failed to create user');
    // Automatically formatted as { status: false, message: "Failed to create user" }
  }
  return user;
}
```

## WebSocket Responses

Note: The response format interceptor only applies to HTTP requests. WebSocket events maintain their original format for real-time communication.
