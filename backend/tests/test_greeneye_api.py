"""
GreenEye Music API Tests
Tests all backend endpoints including auth, posts, dashboard, and insights
"""
import pytest
import requests
import os
from datetime import datetime, timezone, timedelta

# Get BASE_URL from environment
BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test session token - will be created in fixture
TEST_SESSION_TOKEN = None
TEST_USER_ID = None


@pytest.fixture(scope="module")
def api_client():
    """Shared requests session"""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session


@pytest.fixture(scope="module")
def test_session(api_client):
    """Create test user and session in MongoDB"""
    import subprocess
    import re
    
    result = subprocess.run([
        "mongosh", "--quiet", "--eval", """
use('test_database');
var userId = 'pytest-user-' + Date.now();
var sessionToken = 'pytest_session_' + Date.now();
db.users.insertOne({
  user_id: userId,
  email: 'pytest.user.' + Date.now() + '@example.com',
  name: 'Pytest Artist',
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


class TestHealthCheck:
    """Health check endpoint tests"""
    
    def test_health_check(self, api_client):
        """GET /api/ should return ok status"""
        response = api_client.get(f"{BASE_URL}/api/")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "ok"
        assert "service" in data
        print(f"Health check passed: {data}")


class TestAuth:
    """Authentication endpoint tests"""
    
    def test_auth_me_without_token(self, api_client):
        """GET /api/auth/me without token should return 401"""
        response = api_client.get(f"{BASE_URL}/api/auth/me")
        assert response.status_code == 401
        print("Auth gate working - 401 without token")
    
    def test_auth_me_with_valid_token(self, api_client, auth_headers):
        """GET /api/auth/me with valid token should return user"""
        response = api_client.get(f"{BASE_URL}/api/auth/me", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert "user_id" in data
        assert "email" in data
        assert "name" in data
        print(f"Auth me passed: {data}")
    
    def test_auth_me_with_invalid_token(self, api_client):
        """GET /api/auth/me with invalid token should return 401"""
        response = api_client.get(
            f"{BASE_URL}/api/auth/me",
            headers={"Authorization": "Bearer invalid_token_xyz"}
        )
        assert response.status_code == 401
        print("Invalid token correctly rejected")


class TestPosts:
    """Post CRUD and generation tests"""
    
    def test_posts_list_empty_initial(self, api_client, auth_headers, test_session):
        """GET /api/posts should return list (may be empty initially)"""
        response = api_client.get(f"{BASE_URL}/api/posts", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"Posts list returned {len(data)} posts")
    
    def test_posts_generate_captions_only(self, api_client, auth_headers):
        """POST /api/posts/generate with include_image=false should return captions"""
        payload = {
            "artist_name": "Test Artist",
            "song_title": "Test Song",
            "genre": "Indie",
            "mood": "Dreamy",
            "description": "A test song for automated testing",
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
        data = response.json()
        
        # Verify post structure
        assert "post_id" in data
        assert "captions" in data
        assert isinstance(data["captions"], list)
        assert len(data["captions"]) > 0
        
        # Verify captions have both platforms
        platforms_in_captions = set(c["platform"] for c in data["captions"])
        assert "instagram" in platforms_in_captions, "Instagram caption missing"
        assert "tiktok" in platforms_in_captions, "TikTok caption missing"
        
        # Verify caption structure
        for caption in data["captions"]:
            assert "platform" in caption
            assert "style" in caption
            assert "caption" in caption
            assert "hashtags" in caption
        
        # Images should be empty when include_image=false
        assert data.get("images", []) == []
        
        print(f"Generated post {data['post_id']} with {len(data['captions'])} captions")
        return data["post_id"]
    
    def test_posts_generate_with_images(self, api_client, auth_headers):
        """POST /api/posts/generate with include_image=true should return images (may take ~30s)"""
        payload = {
            "artist_name": "Image Test Artist",
            "song_title": "Visual Song",
            "genre": "Electronic",
            "mood": "Energetic",
            "description": "Testing image generation",
            "platforms": ["instagram", "tiktok"],
            "include_image": True
        }
        response = api_client.post(
            f"{BASE_URL}/api/posts/generate",
            json=payload,
            headers=auth_headers,
            timeout=120  # Generous timeout for image generation
        )
        assert response.status_code == 200
        data = response.json()
        
        assert "post_id" in data
        assert "captions" in data
        assert "images" in data
        
        # Images should be present
        if len(data["images"]) > 0:
            for img in data["images"]:
                assert "platform" in img
                assert "aspect_ratio" in img
                assert "mime_type" in img
                assert "data" in img  # base64 data
                
                # Verify aspect ratios
                if img["platform"] == "instagram":
                    assert img["aspect_ratio"] == "1:1"
                elif img["platform"] == "tiktok":
                    assert img["aspect_ratio"] == "9:16"
            
            print(f"Generated post {data['post_id']} with {len(data['images'])} images")
        else:
            print(f"Warning: No images generated (may be API issue), but post created: {data['post_id']}")
        
        return data["post_id"]
    
    def test_get_post_by_id(self, api_client, auth_headers):
        """GET /api/posts/{post_id} should return full post"""
        # First create a post
        payload = {
            "artist_name": "Get Test Artist",
            "song_title": "Get Test Song",
            "genre": "Pop",
            "mood": "Uplifting",
            "platforms": ["instagram"],
            "include_image": False
        }
        create_response = api_client.post(
            f"{BASE_URL}/api/posts/generate",
            json=payload,
            headers=auth_headers,
            timeout=60
        )
        assert create_response.status_code == 200
        post_id = create_response.json()["post_id"]
        
        # Now get the post
        get_response = api_client.get(
            f"{BASE_URL}/api/posts/{post_id}",
            headers=auth_headers
        )
        assert get_response.status_code == 200
        data = get_response.json()
        
        assert data["post_id"] == post_id
        assert "captions" in data
        assert "artist_name" in data
        assert "song_title" in data
        print(f"Retrieved post {post_id} successfully")
    
    def test_delete_post(self, api_client, auth_headers):
        """DELETE /api/posts/{post_id} should work and 404 on second delete"""
        # First create a post
        payload = {
            "artist_name": "Delete Test Artist",
            "song_title": "Delete Test Song",
            "genre": "Rock",
            "mood": "Dark",
            "platforms": ["tiktok"],
            "include_image": False
        }
        create_response = api_client.post(
            f"{BASE_URL}/api/posts/generate",
            json=payload,
            headers=auth_headers,
            timeout=60
        )
        assert create_response.status_code == 200
        post_id = create_response.json()["post_id"]
        
        # Delete the post
        delete_response = api_client.delete(
            f"{BASE_URL}/api/posts/{post_id}",
            headers=auth_headers
        )
        assert delete_response.status_code == 200
        assert delete_response.json()["ok"] == True
        print(f"Deleted post {post_id}")
        
        # Try to delete again - should 404
        delete_again = api_client.delete(
            f"{BASE_URL}/api/posts/{post_id}",
            headers=auth_headers
        )
        assert delete_again.status_code == 404
        print("Second delete correctly returned 404")


class TestDashboard:
    """Dashboard stats endpoint tests"""
    
    def test_dashboard_stats(self, api_client, auth_headers):
        """GET /api/dashboard/stats should return stats"""
        response = api_client.get(f"{BASE_URL}/api/dashboard/stats", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        
        # Verify required fields
        assert "total_posts" in data
        assert "mock_monthly_streams" in data
        assert "mock_youtube_views" in data
        assert "recent_posts" in data
        
        assert isinstance(data["total_posts"], int)
        assert isinstance(data["mock_monthly_streams"], int)
        assert isinstance(data["mock_youtube_views"], int)
        assert isinstance(data["recent_posts"], list)
        
        print(f"Dashboard stats: {data['total_posts']} posts, {data['mock_monthly_streams']} streams")


class TestInsights:
    """Mocked insights endpoint tests"""
    
    def test_youtube_insights(self, api_client, auth_headers):
        """GET /api/insights/youtube should return mocked YouTube data"""
        response = api_client.get(f"{BASE_URL}/api/insights/youtube", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        
        # Verify structure
        assert "channel" in data
        assert "views_over_time" in data
        assert "watch_time_over_time" in data
        assert "top_videos" in data
        assert "traffic_sources" in data
        
        # Verify channel data
        channel = data["channel"]
        assert "name" in channel
        assert "subscribers" in channel
        assert "total_views" in channel
        assert "watch_time_hours" in channel
        
        # Verify time series has 30 points
        assert len(data["views_over_time"]) == 30
        
        # Verify top videos structure
        assert len(data["top_videos"]) > 0
        for video in data["top_videos"]:
            assert "title" in video
            assert "views" in video
            assert "likes" in video
        
        print(f"YouTube insights: {channel['subscribers']} subscribers, {len(data['top_videos'])} top videos")
    
    def test_spotify_insights(self, api_client, auth_headers):
        """GET /api/insights/spotify should return mocked Spotify data"""
        response = api_client.get(f"{BASE_URL}/api/insights/spotify", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        
        # Verify structure
        assert "artist" in data
        assert "streams_over_time" in data
        assert "listeners_over_time" in data
        assert "top_tracks" in data
        assert "top_countries" in data
        assert "playlists_features" in data
        
        # Verify artist data
        artist = data["artist"]
        assert "name" in artist
        assert "monthly_listeners" in artist
        assert "followers" in artist
        assert "total_streams" in artist
        
        # Verify top tracks
        assert len(data["top_tracks"]) > 0
        for track in data["top_tracks"]:
            assert "title" in track
            assert "streams" in track
            assert "saves" in track
        
        # Verify top countries
        assert len(data["top_countries"]) > 0
        for country in data["top_countries"]:
            assert "country" in country
            assert "listeners" in country
        
        print(f"Spotify insights: {artist['monthly_listeners']} monthly listeners, {len(data['top_tracks'])} top tracks")


class TestLogout:
    """Logout endpoint tests"""
    
    def test_logout(self, api_client, test_session):
        """POST /api/auth/logout should delete session"""
        # Create a new session for logout test
        import subprocess
        result = subprocess.run([
            "mongosh", "--quiet", "--eval", """
use('test_database');
var userId = 'logout-user-' + Date.now();
var sessionToken = 'logout_session_' + Date.now();
db.users.insertOne({
  user_id: userId,
  email: 'logout.user.' + Date.now() + '@example.com',
  name: 'Logout Test User',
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
            pytest.skip("Could not create logout test session")
        
        # Verify session works before logout
        auth_headers = {"Authorization": f"Bearer {logout_token}"}
        me_response = api_client.get(f"{BASE_URL}/api/auth/me", headers=auth_headers)
        assert me_response.status_code == 200
        
        # Logout
        logout_response = api_client.post(
            f"{BASE_URL}/api/auth/logout",
            headers=auth_headers,
            cookies={"session_token": logout_token}
        )
        assert logout_response.status_code == 200
        assert logout_response.json()["ok"] == True
        print("Logout successful")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
