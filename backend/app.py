from flask import Flask, request, jsonify
from flask_cors import CORS
import requests
import re
import sqlite3
import jwt
import datetime
from functools import wraps

app = Flask(__name__)
CORS(app)
app.config['SECRET_KEY'] = 'your-secret-key-change-this-in-production'

# ===== IMPORTANT: REPLACE WITH YOUR ACTUAL YOUTUBE API KEY =====
# Get from: https://console.cloud.google.com/apis/credentials
YOUTUBE_API_KEY = 'AIzaSyDPdRzLwsiKI_ysxg2Bb7uUByA1P1B5J-4'

# Database setup
def init_db():
    conn = sqlite3.connect('youtube_stats.db')
    c = conn.cursor()
    c.execute('''CREATE TABLE IF NOT EXISTS users
                 (id INTEGER PRIMARY KEY AUTOINCREMENT,
                  name TEXT NOT NULL,
                  email TEXT UNIQUE NOT NULL,
                  password TEXT NOT NULL,
                  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)''')
    c.execute('''CREATE TABLE IF NOT EXISTS search_history
                 (id INTEGER PRIMARY KEY AUTOINCREMENT,
                  user_id INTEGER,
                  channel_name TEXT,
                  channel_id TEXT,
                  searched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                  FOREIGN KEY (user_id) REFERENCES users (id))''')
    conn.commit()
    conn.close()

init_db()

# JWT Token required decorator
def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get('Authorization')
        if not token:
            return jsonify({'message': 'Token is missing!'}), 401
        try:
            token = token.split(' ')[1]
            data = jwt.decode(token, app.config['SECRET_KEY'], algorithms=['HS256'])
            current_user = data['user_id']
        except:
            return jsonify({'message': 'Token is invalid!'}), 401
        return f(current_user, *args, **kwargs)
    return decorated

# ===== AUTH ROUTES =====
@app.route('/api/signup', methods=['POST'])
def signup():
    data = request.get_json()
    name = data.get('name')
    email = data.get('email')
    password = data.get('password')
    
    if not name or not email or not password:
        return jsonify({'message': 'All fields are required'}), 400
    
    import hashlib
    hashed_password = hashlib.sha256(password.encode()).hexdigest()
    
    try:
        conn = sqlite3.connect('youtube_stats.db')
        c = conn.cursor()
        c.execute("INSERT INTO users (name, email, password) VALUES (?, ?, ?)", 
                  (name, email, hashed_password))
        conn.commit()
        conn.close()
        return jsonify({'message': 'User created successfully!'}), 201
    except sqlite3.IntegrityError:
        return jsonify({'message': 'Email already exists!'}), 400

@app.route('/api/login', methods=['POST'])
def login():
    data = request.get_json()
    email = data.get('email')
    password = data.get('password')
    
    if not email or not password:
        return jsonify({'message': 'Email and password required'}), 400
    
    import hashlib
    hashed_password = hashlib.sha256(password.encode()).hexdigest()
    
    conn = sqlite3.connect('youtube_stats.db')
    c = conn.cursor()
    c.execute("SELECT id, name, email FROM users WHERE email = ? AND password = ?", 
              (email, hashed_password))
    user = c.fetchone()
    conn.close()
    
    if user:
        token = jwt.encode({
            'user_id': user[0],
            'email': user[2],
            'exp': datetime.datetime.utcnow() + datetime.timedelta(hours=24)
        }, app.config['SECRET_KEY'], algorithm='HS256')
        
        return jsonify({
            'token': token,
            'user': {
                'id': user[0],
                'name': user[1],
                'email': user[2]
            }
        }), 200
    
    return jsonify({'message': 'Invalid credentials'}), 401

# ===== YOUTUBE API ROUTES =====
def extract_channel_id(query):
    """Extract channel ID from various formats"""
    if query.startswith('UC') and len(query) == 24:
        return query
    
    url_patterns = [
        r'youtube\.com/channel/(UC[a-zA-Z0-9_-]{22})',
        r'youtube\.com/c/([a-zA-Z0-9_-]+)',
        r'youtube\.com/@([a-zA-Z0-9_-]+)',
        r'youtu\.be/([a-zA-Z0-9_-]+)'
    ]
    
    for pattern in url_patterns:
        match = re.search(pattern, query)
        if match:
            handle = match.group(1)
            search_url = f"https://www.googleapis.com/youtube/v3/search?part=snippet&q={handle}&type=channel&key={YOUTUBE_API_KEY}"
            response = requests.get(search_url)
            if response.status_code == 200:
                data = response.json()
                if data.get('items'):
                    return data['items'][0]['snippet']['channelId']
            return handle
    
    search_url = f"https://www.googleapis.com/youtube/v3/search?part=snippet&q={query}&type=channel&maxResults=1&key={YOUTUBE_API_KEY}"
    response = requests.get(search_url)
    if response.status_code == 200:
        data = response.json()
        if data.get('items'):
            return data['items'][0]['snippet']['channelId']
    
    return None

@app.route('/api/channel/<query>', methods=['GET'])
@token_required
def get_channel_stats(current_user, query):
    conn = sqlite3.connect('youtube_stats.db')
    c = conn.cursor()
    c.execute("INSERT INTO search_history (user_id, channel_name) VALUES (?, ?)", 
              (current_user, query))
    conn.commit()
    conn.close()
    
    channel_id = extract_channel_id(query)
    if not channel_id:
        return jsonify({'message': 'Channel not found'}), 404
    
    channel_url = f"https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&id={channel_id}&key={YOUTUBE_API_KEY}"
    response = requests.get(channel_url)
    
    if response.status_code != 200:
        return jsonify({'message': 'Error fetching channel data'}), 500
    
    data = response.json()
    if not data.get('items'):
        return jsonify({'message': 'Channel not found'}), 404
    
    channel = data['items'][0]
    snippet = channel['snippet']
    stats = channel['statistics']
    
    videos_url = f"https://www.googleapis.com/youtube/v3/search?part=snippet&channelId={channel_id}&maxResults=10&order=date&type=video&key={YOUTUBE_API_KEY}"
    videos_response = requests.get(videos_url)
    videos_data = videos_response.json() if videos_response.status_code == 200 else {'items': []}
    
    video_details = []
    if videos_data.get('items'):
        video_ids = [item['id']['videoId'] for item in videos_data['items'] if 'videoId' in item['id']]
        if video_ids:
            details_url = f"https://www.googleapis.com/youtube/v3/videos?part=statistics,contentDetails&id={','.join(video_ids)}&key={YOUTUBE_API_KEY}"
            details_response = requests.get(details_url)
            if details_response.status_code == 200:
                details_data = details_response.json()
                video_stats = {item['id']: item for item in details_data.get('items', [])}
                
                for video in videos_data['items']:
                    video_id = video['id']['videoId']
                    if video_id in video_stats:
                        stat = video_stats[video_id]['statistics']
                        video_details.append({
                            'id': video_id,
                            'title': video['snippet']['title'],
                            'thumbnail': video['snippet']['thumbnails']['default']['url'],
                            'views': stat.get('viewCount', 0),
                            'likes': stat.get('likeCount', 0),
                            'comments': stat.get('commentCount', 0),
                            'publishedAt': video['snippet']['publishedAt']
                        })
    
    subs = int(stats.get('subscriberCount', 0))
    views = int(stats.get('viewCount', 0))
    videos = int(stats.get('videoCount', 0))
    
    engagement_rate = 0
    if subs > 0 and videos > 0:
        engagement_rate = (views / videos / subs) * 100
        engagement_rate = min(engagement_rate, 100)
    
    result = {
        'channel': {
            'id': channel_id,
            'name': snippet['title'],
            'description': snippet['description'],
            'thumbnail': snippet['thumbnails']['default']['url'],
            'thumbnail_high': snippet['thumbnails']['high']['url'],
            'subscribers': format_number(subs),
            'subscribers_raw': subs,
            'views': format_number(views),
            'views_raw': views,
            'videos': format_number(videos),
            'videos_raw': videos,
            'joined': snippet['publishedAt'].split('T')[0],
            'country': snippet.get('country', 'Unknown'),
            'engagement_rate': f"{engagement_rate:.1f}%"
        },
        'videos': video_details
    }
    
    return jsonify(result), 200

def format_number(num):
    if num >= 1000000000:
        return f"{num/1000000000:.1f}B"
    if num >= 1000000:
        return f"{num/1000000:.1f}M"
    if num >= 1000:
        return f"{num/1000:.1f}K"
    return str(num)

@app.route('/api/search-history', methods=['GET'])
@token_required
def get_search_history(current_user):
    conn = sqlite3.connect('youtube_stats.db')
    c = conn.cursor()
    c.execute("SELECT channel_name, searched_at FROM search_history WHERE user_id = ? ORDER BY searched_at DESC LIMIT 10", 
              (current_user,))
    history = c.fetchall()
    conn.close()
    
    return jsonify([{'channel': h[0], 'timestamp': h[1]} for h in history]), 200

@app.route('/api/test', methods=['GET'])
def test():
    return jsonify({'status': 'success', 'message': 'API is working!'}), 200

if __name__ == '__main__':
    print("=" * 50)
    print("🚀 YouTube Stats Analyzer Backend")
    print("=" * 50)
    print("✅ Server running on: http://localhost:5000")
    print("=" * 50)
    app.run(debug=True, port=5000)