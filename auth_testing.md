# Auth-Gated App Testing Playbook (GreenEye Music)

## Step 1: Create Test User & Session
```bash
mongosh --eval "
use('test_database');
var userId = 'test-user-' + Date.now();
var sessionToken = 'test_session_' + Date.now();
db.users.insertOne({
  user_id: userId,
  email: 'test.user.' + Date.now() + '@example.com',
  name: 'Test Artist',
  picture: 'https://via.placeholder.com/150',
  created_at: new Date()
});
db.user_sessions.insertOne({
  user_id: userId,
  session_token: sessionToken,
  expires_at: new Date(Date.now() + 7*24*60*60*1000),
  created_at: new Date()
});
print('Session token: ' + sessionToken);
print('User ID: ' + userId);
"
```

## Step 2: Test Backend API
```bash
curl -X GET "$BACKEND/api/auth/me" -H "Authorization: Bearer YOUR_SESSION_TOKEN"
curl -X GET "$BACKEND/api/posts" -H "Authorization: Bearer YOUR_SESSION_TOKEN"
curl -X GET "$BACKEND/api/insights/youtube" -H "Authorization: Bearer YOUR_SESSION_TOKEN"
curl -X GET "$BACKEND/api/insights/spotify" -H "Authorization: Bearer YOUR_SESSION_TOKEN"
curl -X POST "$BACKEND/api/posts/generate" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_SESSION_TOKEN" \
  -d '{"artist_name":"Test","song_title":"Demo","genre":"Indie","mood":"Dreamy","description":"","platforms":["instagram","tiktok"],"include_image":false}'
```

## Step 3: Browser Testing (Playwright)
```python
await page.context.add_cookies([{
    "name": "session_token",
    "value": "YOUR_SESSION_TOKEN",
    "domain": "YOUR_HOST",
    "path": "/",
    "httpOnly": True,
    "secure": True,
    "sameSite": "None"
}])
await page.goto("https://YOUR_HOST/dashboard")
```

## Checklist
- [x] user_id is a custom UUID (MongoDB `_id` is separate)
- [x] session.user_id matches user.user_id exactly
- [x] All queries use `{"_id": 0}` projection
- [x] Bearer header works as fallback when cookies can't be set cross-origin
