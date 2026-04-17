"""
GreenEye Music API Tests - Iteration 2
Tests new features: Integrations (Meta/YouTube/Spotify OAuth scaffold), PATCH posts, Calendar
"""
import pytest
import requests
import os
import subprocess
from datetime import datetime, timezone, timedelta

# Get BASE_URL from environment
BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')


@pytest.fixture(scope="module")
def api_client():
    """Shared requests session"""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session


@pytest.fixture(scope="module")
def test_session(api_client):
    """Create test user and session in MongoDB"""
    result = subprocess.run([
        "mongosh", "--quiet", "--eval", """
use('test_database');
var userId = 'iter2-user-' + Date.now();
var sessionToken = 'iter2_session_' + Date.now();
db.users.insertOne({
  user_id: userId,
  email: 'iter2.user.' + Date.now() + '@example.com',
  name: 'Iteration 2 Test Artist',
  picture: 'https://via.placeholder.com/150',
  created_at: new Date()
});
db.user_sessions.insertOne({
  user_id: userId,
  session_token: sessionToken,
  expires_at: new Date(Date.now() + 7*24*60*60*1000),
  created_at: new Date()
});
print('SESSION_TOKEN=' + sessionToken);
print('USER_ID=' + userId);
"""
    ], capture_output=True, text=True)
    
    output = result.stdout
    session_token = None
    user_id = None
    
    for line in output.split('\n'):
        if line.startswith('SESSION_TOKEN='):
            session_token = line.split('=')[1].strip()
        if line.startswith('USER_ID='):
            user_id = line.split('=')[1].strip()
    
    if not session_token or not user_id:
        pytest.fail(f"Failed to create test session: {output}")
    
    return {"session_token": session_token, "user_id": user_id}


@pytest.fixture(scope="module")
def auth_headers(test_session):
    """Get auth headers with Bearer token"""
    return {"Authorization": f"Bearer {test_session['session_token']}"}


@pytest.fixture(scope="module")
def test_post(api_client, auth_headers):
    """Create a test post for scheduling tests"""
    payload = {
        "artist_name": "Schedule Test Artist",
        "song_title": "Schedule Test Song",
        "genre": "Indie",
        "mood": "Chill",
        "platforms": ["instagram", "tiktok"],
        "include_image": False
    }
    response = api_client.post(
        f"{BASE_URL}/api/posts/generate",
        json=payload,
        headers=auth_headers,
        timeout=60
    )
    assert response.status_code == 200
    return response.json()


# ==================== INTEGRATIONS STATUS ====================
class TestIntegrationsStatus:
    """Tests for GET /api/integrations/status"""
    
    def test_integrations_status_requires_auth(self, api_client):
        """GET /api/integrations/status without token should return 401"""
        response = api_client.get(f"{BASE_URL}/api/integrations/status")
        assert response.status_code == 401
        print("Integrations status correctly requires auth")
    
    def test_integrations_status_returns_all_providers(self, api_client, auth_headers):
        """GET /api/integrations/status should return meta, youtube, spotify"""
        response = api_client.get(f"{BASE_URL}/api/integrations/status", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        
        # Verify all three providers are present
        assert "meta" in data
        assert "youtube" in data
        assert "spotify" in data
        
        # Verify structure for each provider
        for provider in ["meta", "youtube", "spotify"]:
            assert "configured" in data[provider]
            assert "connected" in data[provider]
            # Since env vars are empty, configured should be False
            assert data[provider]["configured"] == False
            assert data[provider]["connected"] == False
        
        print(f"Integrations status: {data}")


# ==================== INTEGRATIONS CONNECT (503 path) ====================
class TestIntegrationsConnect:
    """Tests for POST /api/integrations/{provider}/connect - 503 when env vars empty"""
    
    def test_meta_connect_returns_503(self, api_client, auth_headers):
        """POST /api/integrations/meta/connect should return 503 with META_APP_ID, META_APP_SECRET message"""
        response = api_client.post(f"{BASE_URL}/api/integrations/meta/connect", headers=auth_headers)
        assert response.status_code == 503
        data = response.json()
        assert "detail" in data
        assert "META_APP_ID" in data["detail"]
        assert "META_APP_SECRET" in data["detail"]
        print(f"Meta connect 503: {data['detail']}")
    
    def test_youtube_connect_returns_503(self, api_client, auth_headers):
        """POST /api/integrations/youtube/connect should return 503 with YOUTUBE_CLIENT_ID/SECRET message"""
        response = api_client.post(f"{BASE_URL}/api/integrations/youtube/connect", headers=auth_headers)
        assert response.status_code == 503
        data = response.json()
        assert "detail" in data
        assert "YOUTUBE_CLIENT_ID" in data["detail"]
        assert "YOUTUBE_CLIENT_SECRET" in data["detail"]
        print(f"YouTube connect 503: {data['detail']}")
    
    def test_spotify_connect_returns_503(self, api_client, auth_headers):
        """POST /api/integrations/spotify/connect should return 503"""
        response = api_client.post(f"{BASE_URL}/api/integrations/spotify/connect", headers=auth_headers)
        assert response.status_code == 503
        data = response.json()
        assert "detail" in data
        print(f"Spotify connect 503: {data['detail']}")
    
    def test_unknown_provider_returns_404(self, api_client, auth_headers):
        """POST /api/integrations/unknown/connect should return 404"""
        response = api_client.post(f"{BASE_URL}/api/integrations/unknown/connect", headers=auth_headers)
        assert response.status_code == 404
        print("Unknown provider correctly returns 404")


# ==================== INTEGRATIONS DISCONNECT ====================
class TestIntegrationsDisconnect:
    """Tests for DELETE /api/integrations/{provider}"""
    
    def test_disconnect_meta_returns_ok(self, api_client, auth_headers):
        """DELETE /api/integrations/meta should return {ok:true} even if not connected"""
        response = api_client.delete(f"{BASE_URL}/api/integrations/meta", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert data["ok"] == True
        print("Meta disconnect returns ok:true")
    
    def test_disconnect_unknown_returns_404(self, api_client, auth_headers):
        """DELETE /api/integrations/unknown should return 404"""
        response = api_client.delete(f"{BASE_URL}/api/integrations/unknown", headers=auth_headers)
        assert response.status_code == 404
        print("Unknown provider disconnect correctly returns 404")


# ==================== PATCH POSTS (Scheduling) ====================
class TestPatchPosts:
    """Tests for PATCH /api/posts/{post_id}"""
    
    def test_patch_post_requires_auth(self, api_client, test_post):
        """PATCH /api/posts/{post_id} without auth should return 401"""
        response = api_client.patch(
            f"{BASE_URL}/api/posts/{test_post['post_id']}",
            json={"status": "scheduled"}
        )
        assert response.status_code == 401
        print("PATCH post correctly requires auth")
    
    def test_patch_post_schedule(self, api_client, auth_headers, test_post):
        """PATCH /api/posts/{post_id} with scheduled_at and status should update post"""
        scheduled_time = (datetime.now(timezone.utc) + timedelta(days=1)).isoformat()
        response = api_client.patch(
            f"{BASE_URL}/api/posts/{test_post['post_id']}",
            json={"scheduled_at": scheduled_time, "status": "scheduled"},
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        
        # Verify the response contains the updated fields
        assert "post_id" in data
        assert data["post_id"] == test_post["post_id"]
        assert "scheduled_at" in data
        assert data["status"] == "scheduled"
        print(f"Post scheduled: {data['scheduled_at']}, status: {data['status']}")
    
    def test_patch_post_invalid_status(self, api_client, auth_headers, test_post):
        """PATCH /api/posts/{post_id} with invalid status should return 400"""
        response = api_client.patch(
            f"{BASE_URL}/api/posts/{test_post['post_id']}",
            json={"status": "invalid"},
            headers=auth_headers
        )
        assert response.status_code == 400
        print("Invalid status correctly returns 400")
    
    def test_patch_post_invalid_scheduled_at(self, api_client, auth_headers, test_post):
        """PATCH /api/posts/{post_id} with invalid scheduled_at should return 400"""
        response = api_client.patch(
            f"{BASE_URL}/api/posts/{test_post['post_id']}",
            json={"scheduled_at": "not-a-date"},
            headers=auth_headers
        )
        assert response.status_code == 400
        print("Invalid scheduled_at correctly returns 400")
    
    def test_patch_post_clear_scheduled_at(self, api_client, auth_headers, test_post):
        """PATCH /api/posts/{post_id} with scheduled_at='' should clear the field"""
        # First schedule it
        scheduled_time = (datetime.now(timezone.utc) + timedelta(days=2)).isoformat()
        api_client.patch(
            f"{BASE_URL}/api/posts/{test_post['post_id']}",
            json={"scheduled_at": scheduled_time, "status": "scheduled"},
            headers=auth_headers
        )
        
        # Now clear it
        response = api_client.patch(
            f"{BASE_URL}/api/posts/{test_post['post_id']}",
            json={"scheduled_at": "", "status": "draft"},
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        
        # scheduled_at should be cleared (not present or None)
        assert data.get("scheduled_at") is None or "scheduled_at" not in data
        assert data["status"] == "draft"
        print("Cleared scheduled_at successfully")
    
    def test_patch_post_not_found(self, api_client, auth_headers):
        """PATCH /api/posts/invalid-id should return 404"""
        response = api_client.patch(
            f"{BASE_URL}/api/posts/invalid-id-xyz",
            json={"status": "scheduled"},
            headers=auth_headers
        )
        assert response.status_code == 404
        print("Invalid post_id correctly returns 404")


# ==================== CALENDAR ====================
class TestCalendar:
    """Tests for GET /api/calendar"""
    
    def test_calendar_requires_auth(self, api_client):
        """GET /api/calendar without auth should return 401"""
        response = api_client.get(f"{BASE_URL}/api/calendar")
        assert response.status_code == 401
        print("Calendar correctly requires auth")
    
    def test_calendar_empty_for_fresh_user(self, api_client):
        """GET /api/calendar should return [] for a fresh user with no scheduled posts"""
        # Create a fresh user
        result = subprocess.run([
            "mongosh", "--quiet", "--eval", """
use('test_database');
var userId = 'fresh-cal-user-' + Date.now();
var sessionToken = 'fresh_cal_session_' + Date.now();
db.users.insertOne({
  user_id: userId,
  email: 'fresh.cal.' + Date.now() + '@example.com',
  name: 'Fresh Calendar User',
  created_at: new Date()
});
db.user_sessions.insertOne({
  user_id: userId,
  session_token: sessionToken,
  expires_at: new Date(Date.now() + 7*24*60*60*1000),
  created_at: new Date()
});
print('SESSION_TOKEN=' + sessionToken);
"""
        ], capture_output=True, text=True)
        
        fresh_token = None
        for line in result.stdout.split('\n'):
            if line.startswith('SESSION_TOKEN='):
                fresh_token = line.split('=')[1].strip()
        
        if not fresh_token:
            pytest.skip("Could not create fresh user")
        
        response = api_client.get(
            f"{BASE_URL}/api/calendar",
            headers={"Authorization": f"Bearer {fresh_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert data == []
        print("Fresh user calendar is empty []")
    
    def test_calendar_returns_scheduled_posts(self, api_client, auth_headers, test_post):
        """GET /api/calendar should return only posts with scheduled_at set, sorted asc"""
        # Schedule the test post
        scheduled_time = (datetime.now(timezone.utc) + timedelta(days=3)).isoformat()
        api_client.patch(
            f"{BASE_URL}/api/posts/{test_post['post_id']}",
            json={"scheduled_at": scheduled_time, "status": "scheduled"},
            headers=auth_headers
        )
        
        response = api_client.get(f"{BASE_URL}/api/calendar", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        
        assert isinstance(data, list)
        # Should have at least one scheduled post
        assert len(data) >= 1
        
        # Find our test post
        found = False
        for item in data:
            if item["post_id"] == test_post["post_id"]:
                found = True
                assert "song_title" in item
                assert "artist_name" in item
                assert "platforms" in item
                assert "scheduled_at" in item
                assert "status" in item
                break
        
        assert found, "Test post not found in calendar"
        
        # Verify sorted by scheduled_at ascending
        if len(data) > 1:
            for i in range(len(data) - 1):
                assert data[i]["scheduled_at"] <= data[i+1]["scheduled_at"]
        
        print(f"Calendar returned {len(data)} scheduled posts")


# ==================== REGRESSION TESTS ====================
class TestRegression:
    """Regression tests for existing endpoints"""
    
    def test_auth_me(self, api_client, auth_headers):
        """GET /api/auth/me should still work"""
        response = api_client.get(f"{BASE_URL}/api/auth/me", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert "user_id" in data
        assert "email" in data
        print("Regression: /api/auth/me works")
    
    def test_posts_list(self, api_client, auth_headers):
        """GET /api/posts should still work"""
        response = api_client.get(f"{BASE_URL}/api/posts", headers=auth_headers)
        assert response.status_code == 200
        assert isinstance(response.json(), list)
        print("Regression: /api/posts works")
    
    def test_posts_generate(self, api_client, auth_headers):
        """POST /api/posts/generate should still work"""
        payload = {
            "artist_name": "Regression Artist",
            "song_title": "Regression Song",
            "genre": "Pop",
            "mood": "Happy",
            "platforms": ["instagram"],
            "include_image": False
        }
        response = api_client.post(
            f"{BASE_URL}/api/posts/generate",
            json=payload,
            headers=auth_headers,
            timeout=60
        )
        assert response.status_code == 200
        data = response.json()
        assert "post_id" in data
        assert "captions" in data
        print(f"Regression: /api/posts/generate works - {data['post_id']}")
        return data["post_id"]
    
    def test_posts_get_by_id(self, api_client, auth_headers):
        """GET /api/posts/{id} should still work"""
        # First create a post
        post_id = self.test_posts_generate(api_client, auth_headers)
        
        response = api_client.get(f"{BASE_URL}/api/posts/{post_id}", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert data["post_id"] == post_id
        print("Regression: /api/posts/{id} works")
    
    def test_posts_delete(self, api_client, auth_headers):
        """DELETE /api/posts/{id} should still work"""
        # Create a post to delete
        payload = {
            "artist_name": "Delete Regression",
            "song_title": "Delete Song",
            "genre": "Rock",
            "mood": "Angry",
            "platforms": ["tiktok"],
            "include_image": False
        }
        create_resp = api_client.post(
            f"{BASE_URL}/api/posts/generate",
            json=payload,
            headers=auth_headers,
            timeout=60
        )
        post_id = create_resp.json()["post_id"]
        
        response = api_client.delete(f"{BASE_URL}/api/posts/{post_id}", headers=auth_headers)
        assert response.status_code == 200
        assert response.json()["ok"] == True
        print("Regression: DELETE /api/posts/{id} works")
    
    def test_dashboard_stats(self, api_client, auth_headers):
        """GET /api/dashboard/stats should still work"""
        response = api_client.get(f"{BASE_URL}/api/dashboard/stats", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert "total_posts" in data
        assert "mock_monthly_streams" in data
        print("Regression: /api/dashboard/stats works")
    
    def test_insights_youtube(self, api_client, auth_headers):
        """GET /api/insights/youtube should still work (MOCKED)"""
        response = api_client.get(f"{BASE_URL}/api/insights/youtube", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert "channel" in data
        assert "views_over_time" in data
        print("Regression: /api/insights/youtube works (MOCKED)")
    
    def test_insights_spotify(self, api_client, auth_headers):
        """GET /api/insights/spotify should still work (MOCKED)"""
        response = api_client.get(f"{BASE_URL}/api/insights/spotify", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert "artist" in data
        assert "streams_over_time" in data
        print("Regression: /api/insights/spotify works (MOCKED)")
    
    def test_auth_logout(self, api_client):
        """POST /api/auth/logout should still work"""
        # Create a session to logout
        result = subprocess.run([
            "mongosh", "--quiet", "--eval", """
use('test_database');
var userId = 'logout-reg-' + Date.now();
var sessionToken = 'logout_reg_' + Date.now();
db.users.insertOne({
  user_id: userId,
  email: 'logout.reg.' + Date.now() + '@example.com',
  name: 'Logout Regression',
  created_at: new Date()
});
db.user_sessions.insertOne({
  user_id: userId,
  session_token: sessionToken,
  expires_at: new Date(Date.now() + 7*24*60*60*1000),
  created_at: new Date()
});
print('SESSION_TOKEN=' + sessionToken);
"""
        ], capture_output=True, text=True)
        
        logout_token = None
        for line in result.stdout.split('\n'):
            if line.startswith('SESSION_TOKEN='):
                logout_token = line.split('=')[1].strip()
        
        if not logout_token:
            pytest.skip("Could not create logout session")
        
        response = api_client.post(
            f"{BASE_URL}/api/auth/logout",
            headers={"Authorization": f"Bearer {logout_token}"},
            cookies={"session_token": logout_token}
        )
        assert response.status_code == 200
        assert response.json()["ok"] == True
        print("Regression: /api/auth/logout works")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
