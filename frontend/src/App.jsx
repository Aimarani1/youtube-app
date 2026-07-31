import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

function App() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState('welcome');
  const [searchQuery, setSearchQuery] = useState('');
  const [channel, setChannel] = useState(null);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    try {
      const res = await axios.post(`${API_URL}/login`, { email, password });
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      setUser(res.data.user);
      setPage('search');
      alert('Login successful! 🎉');
    } catch (err) {
      alert('Login failed: ' + (err.response?.data?.message || 'Check credentials'));
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    const name = document.getElementById('signupName').value;
    const email = document.getElementById('signupEmail').value;
    const password = document.getElementById('signupPassword').value;
    const confirm = document.getElementById('signupConfirm').value;
    
    if (password !== confirm) {
      alert('Passwords do not match');
      return;
    }
    
    try {
      await axios.post(`${API_URL}/signup`, { name, email, password });
      alert('Account created! Please login.');
      setPage('login');
    } catch (err) {
      alert('Signup failed: ' + (err.response?.data?.message || 'Try again'));
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setPage('welcome');
  };

  const searchChannel = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    
    setLoading(true);
    const token = localStorage.getItem('token');
    
    try {
      const res = await axios.get(`${API_URL}/channel/${encodeURIComponent(searchQuery)}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setChannel(res.data.channel);
      setVideos(res.data.videos || []);
      setPage('channel');
    } catch (err) {
      alert('Channel not found: ' + (err.response?.data?.message || 'Try another search'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = JSON.parse(localStorage.getItem('user'));
    if (token && userData) {
      setUser(userData);
      setPage('search');
    }
  }, []);

  // Welcome Page
  if (page === 'welcome') {
    return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(145deg, #eef2ff, #ffffff)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', padding: '20px' }}>
          <div style={{ fontSize: '60px', marginBottom: '20px' }}>🤖 📈 🎥</div>
          <h1 style={{ fontSize: '48px', fontWeight: 'bold', marginBottom: '10px' }}>
            Welcome to <span style={{ background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>YouTube Channel Stats Analyzer</span>
          </h1>
          <p style={{ fontSize: '20px', color: '#6b7280', maxWidth: '600px', margin: '20px auto' }}>
            Discover powerful insights about any YouTube channel instantly.
          </p>
          <button onClick={() => setPage('login')} style={{ padding: '15px 40px', background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', color: 'white', border: 'none', borderRadius: '50px', fontSize: '18px', fontWeight: 'bold', cursor: 'pointer', boxShadow: '0 8px 25px rgba(59,130,246,0.3)' }}>
            Get Started
          </button>
        </div>
      </div>
    );
  }

  // Login Page
  if (page === 'login') {
    return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(145deg, #eef2ff, #ffffff)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
        <div style={{ background: 'rgba(255,255,255,0.6)', backdropFilter: 'blur(12px)', padding: '40px', borderRadius: '30px', maxWidth: '400px', width: '100%', boxShadow: '0 20px 60px rgba(0,0,0,0.1)' }}>
          <div style={{ textAlign: 'center', fontSize: '60px', marginBottom: '10px' }}>🤖</div>
          <h2 style={{ fontSize: '32px', fontWeight: 'bold', textAlign: 'center', marginBottom: '20px' }}>🔐 Login</h2>
          <form onSubmit={handleLogin}>
            <input id="loginEmail" type="email" placeholder="Email" style={{ width: '100%', padding: '15px 20px', borderRadius: '50px', border: '1px solid #e5e7eb', marginBottom: '15px', fontSize: '16px' }} required />
            <input id="loginPassword" type="password" placeholder="Password" style={{ width: '100%', padding: '15px 20px', borderRadius: '50px', border: '1px solid #e5e7eb', marginBottom: '20px', fontSize: '16px' }} required />
            <button type="submit" style={{ width: '100%', padding: '15px', background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', color: 'white', border: 'none', borderRadius: '50px', fontSize: '16px', fontWeight: 'bold', cursor: 'pointer' }}>
              Login
            </button>
          </form>
          <p style={{ textAlign: 'center', marginTop: '15px', color: '#6b7280' }}>
            New user? <button onClick={() => setPage('signup')} style={{ color: '#6366f1', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 'bold' }}>Create Account</button>
          </p>
        </div>
      </div>
    );
  }

  // Signup Page
  if (page === 'signup') {
    return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(145deg, #eef2ff, #ffffff)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
        <div style={{ background: 'rgba(255,255,255,0.6)', backdropFilter: 'blur(12px)', padding: '40px', borderRadius: '30px', maxWidth: '400px', width: '100%', boxShadow: '0 20px 60px rgba(0,0,0,0.1)' }}>
          <h2 style={{ fontSize: '32px', fontWeight: 'bold', textAlign: 'center', marginBottom: '20px' }}>✨ Sign Up</h2>
          <form onSubmit={handleSignup}>
            <input id="signupName" type="text" placeholder="Full Name" style={{ width: '100%', padding: '15px 20px', borderRadius: '50px', border: '1px solid #e5e7eb', marginBottom: '15px', fontSize: '16px' }} required />
            <input id="signupEmail" type="email" placeholder="Email" style={{ width: '100%', padding: '15px 20px', borderRadius: '50px', border: '1px solid #e5e7eb', marginBottom: '15px', fontSize: '16px' }} required />
            <input id="signupPassword" type="password" placeholder="Password" style={{ width: '100%', padding: '15px 20px', borderRadius: '50px', border: '1px solid #e5e7eb', marginBottom: '15px', fontSize: '16px' }} required />
            <input id="signupConfirm" type="password" placeholder="Confirm Password" style={{ width: '100%', padding: '15px 20px', borderRadius: '50px', border: '1px solid #e5e7eb', marginBottom: '20px', fontSize: '16px' }} required />
            <button type="submit" style={{ width: '100%', padding: '15px', background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', color: 'white', border: 'none', borderRadius: '50px', fontSize: '16px', fontWeight: 'bold', cursor: 'pointer' }}>
              Sign Up
            </button>
          </form>
          <p style={{ textAlign: 'center', marginTop: '15px', color: '#6b7280' }}>
            Already have an account? <button onClick={() => setPage('login')} style={{ color: '#6366f1', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 'bold' }}>Sign In</button>
          </p>
        </div>
      </div>
    );
  }

  // Search Page
  if (page === 'search') {
    return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(145deg, #eef2ff, #ffffff)' }}>
        <div style={{ position: 'sticky', top: 0, zIndex: 50, background: 'rgba(255,255,255,0.6)', backdropFilter: 'blur(12px)', padding: '15px 20px', borderBottom: '1px solid rgba(255,255,255,0.3)' }}>
          <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '24px' }}>📊</span>
              <span style={{ fontSize: '20px', fontWeight: 'bold', background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>YouTube Stats Analyzer</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
              <span style={{ color: '#6b7280' }}>👋 {user?.name}</span>
              <button onClick={handleLogout} style={{ padding: '8px 20px', background: '#fef2f2', color: '#dc2626', border: 'none', borderRadius: '50px', cursor: 'pointer' }}>Logout</button>
            </div>
          </div>
        </div>
        <div style={{ maxWidth: '800px', margin: '0 auto', padding: '60px 20px' }}>
          <div style={{ textAlign: 'center', marginBottom: '30px' }}>
            <h2 style={{ fontSize: '36px', fontWeight: 'bold' }}>🔍 Search YouTube Channel</h2>
            <p style={{ color: '#6b7280' }}>Enter a channel name, URL, or handle to view real statistics</p>
          </div>
          <form onSubmit={searchChannel} style={{ display: 'flex', gap: '15px' }}>
            <input type="text" placeholder="Enter channel name, @handle, or URL" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} style={{ flex: 1, padding: '18px 25px', borderRadius: '50px', border: '1px solid #e5e7eb', fontSize: '16px', background: 'rgba(255,255,255,0.8)' }} />
            <button type="submit" disabled={loading} style={{ padding: '18px 35px', background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', color: 'white', border: 'none', borderRadius: '50px', fontSize: '16px', fontWeight: 'bold', cursor: 'pointer' }}>
              {loading ? 'Searching...' : '🔍 Search'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Channel Page
  if (page === 'channel' && channel) {
    const formatNumber = (num) => {
      if (num >= 1000000000) return (num/1000000000).toFixed(1) + 'B';
      if (num >= 1000000) return (num/1000000).toFixed(1) + 'M';
      if (num >= 1000) return (num/1000).toFixed(1) + 'K';
      return num.toString();
    };

    return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(145deg, #eef2ff, #ffffff)' }}>
        <div style={{ position: 'sticky', top: 0, zIndex: 50, background: 'rgba(255,255,255,0.6)', backdropFilter: 'blur(12px)', padding: '15px 20px', borderBottom: '1px solid rgba(255,255,255,0.3)' }}>
          <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '24px' }}>📊</span>
              <span style={{ fontSize: '20px', fontWeight: 'bold', background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>YouTube Stats Analyzer</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
              <span style={{ color: '#6b7280' }}>👋 {user?.name}</span>
              <button onClick={handleLogout} style={{ padding: '8px 20px', background: '#fef2f2', color: '#dc2626', border: 'none', borderRadius: '50px', cursor: 'pointer' }}>Logout</button>
            </div>
          </div>
        </div>
        <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '30px 20px' }}>
          <button onClick={() => setPage('search')} style={{ color: '#6366f1', background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px', marginBottom: '20px' }}>← Back to Search</button>

          <div style={{ background: 'rgba(255,255,255,0.6)', backdropFilter: 'blur(12px)', padding: '30px', borderRadius: '25px', marginBottom: '30px', border: '1px solid rgba(255,255,255,0.3)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '25px', flexWrap: 'wrap' }}>
              <img src={channel.thumbnail_high || channel.thumbnail} alt={channel.name} style={{ width: '100px', height: '100px', borderRadius: '50%', border: '4px solid #c7d2fe' }} />
              <div>
                <h2 style={{ fontSize: '28px', fontWeight: 'bold' }}>{channel.name}</h2>
                <p style={{ color: '#6b7280' }}>{channel.description?.substring(0, 150)}...</p>
                <div style={{ display: 'flex', gap: '20px', marginTop: '10px', fontSize: '14px', color: '#6b7280' }}>
                  <span>📅 Joined {channel.joined}</span>
                  <span>🌍 {channel.country}</span>
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '15px', marginBottom: '30px' }}>
            <div style={{ background: 'white', padding: '20px', borderRadius: '15px', textAlign: 'center', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
              <div style={{ fontSize: '30px' }}>👥</div>
              <div style={{ fontSize: '22px', fontWeight: 'bold' }}>{channel.subscribers}</div>
              <div style={{ fontSize: '12px', color: '#6b7280' }}>Subscribers</div>
            </div>
            <div style={{ background: 'white', padding: '20px', borderRadius: '15px', textAlign: 'center', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
              <div style={{ fontSize: '30px' }}>👁️</div>
              <div style={{ fontSize: '22px', fontWeight: 'bold' }}>{channel.views}</div>
              <div style={{ fontSize: '12px', color: '#6b7280' }}>Total Views</div>
            </div>
            <div style={{ background: 'white', padding: '20px', borderRadius: '15px', textAlign: 'center', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
              <div style={{ fontSize: '30px' }}>🎥</div>
              <div style={{ fontSize: '22px', fontWeight: 'bold' }}>{channel.videos}</div>
              <div style={{ fontSize: '12px', color: '#6b7280' }}>Videos</div>
            </div>
            <div style={{ background: 'white', padding: '20px', borderRadius: '15px', textAlign: 'center', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
              <div style={{ fontSize: '30px' }}>📈</div>
              <div style={{ fontSize: '22px', fontWeight: 'bold' }}>{channel.engagement_rate}</div>
              <div style={{ fontSize: '12px', color: '#6b7280' }}>Engagement Rate</div>
            </div>
          </div>

          {videos.length > 0 && (
            <div style={{ background: 'white', padding: '25px', borderRadius: '25px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
              <h3 style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '15px' }}>📹 Recent Videos</h3>
              {videos.slice(0, 10).map((video) => (
                <div key={video.id} style={{ display: 'flex', alignItems: 'center', gap: '15px', padding: '12px', borderBottom: '1px solid #f3f4f6' }}>
                  <img src={video.thumbnail} alt={video.title} style={{ width: '120px', borderRadius: '10px' }} />
                  <div style={{ flex: 1 }}>
                    <h4 style={{ fontWeight: '500' }}>{video.title}</h4>
                    <div style={{ display: 'flex', gap: '15px', fontSize: '14px', color: '#6b7280', marginTop: '5px' }}>
                      <span>👁️ {formatNumber(parseInt(video.views) || 0)}</span>
                      <span>👍 {formatNumber(parseInt(video.likes) || 0)}</span>
                      <span>💬 {formatNumber(parseInt(video.comments) || 0)}</span>
                      <span>📅 {new Date(video.publishedAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return <div>Loading...</div>;
}

export default App;