import { useEffect } from 'react';
import './App.css';

function App() {
  useEffect(() => {
    if (document.getElementById('safeGuardBehavior')) return;

    const script = document.createElement('script');
    script.id = 'safeGuardBehavior';
    script.type = 'module';
    script.src = `${process.env.PUBLIC_URL}/app.js`;
    script.onerror = () => {
      const connection = document.getElementById('conn');
      if (connection) {
        connection.textContent = 'App failed to load';
        connection.className = 'pill bad';
      }
      console.error('Failed to load the SafeGuard dashboard module.');
    };
    document.body.appendChild(script);
  }, []);

  return (
    <>
      <header className="topbar">
        <div className="brand">
          <span className="logo">🛡️</span>
          <div>
            <h1>SafeGuard</h1>
            <small>Women Safety SOS System</small>
          </div>
        </div>
        <span id="conn" className="pill">Connecting…</span>
      </header>

      <main className="container">
        <section id="firebaseLoginCard" className="card">
          <div className="card-head"><h3>Connect to your safety device</h3></div>
          <form id="firebaseLoginForm" className="form" autoComplete="on">
            <input
              id="firebaseEmail"
              type="email"
              placeholder="Firebase account email"
              autoComplete="username"
              required
            />
            <input
              id="firebasePassword"
              type="password"
              placeholder="Firebase account password"
              autoComplete="current-password"
              required
            />
            <button type="submit" className="btn primary">Connect</button>
            <p id="firebaseLoginMessage" role="status">
              Sign in with an account enabled for this Firebase project.
            </p>
          </form>
        </section>

        <section id="statusCard" className="hero">
          <div className="hero-icon" id="statusIcon">🛡️</div>
          <div className="hero-text">
            <h2 id="statusTitle">Device status unavailable</h2>
            <p id="statusText">Sign in to check the device and alert status.</p>
          </div>
          <button id="safeBtn" className="btn light hidden">I'm safe – cancel SOS</button>
        </section>

        <button id="startBtn" className="btn primary block">▶ Enable location &amp; alarm sound</button>

        <section className="card">
          <div className="card-head">
            <h3>🚨 SOS Dispatch</h3>
            <span className="badge" id="dispatchBadge">Standby</span>
          </div>
          <div className="dispatch">
            <div className="tile" id="t-police">
              <div className="t-icon">👮</div><b>Police</b><small>100 / 112</small>
              <span className="t-status" id="s-police">Standby</span>
              <a className="call" href="tel:112">📞 Call 112</a>
            </div>
            <div className="tile" id="t-ambulance">
              <div className="t-icon">🚑</div><b>Ambulance</b><small>108</small>
              <span className="t-status" id="s-ambulance">Standby</span>
              <a className="call" href="tel:108">📞 Call 108</a>
            </div>
            <div className="tile" id="t-fire">
              <div className="t-icon">🚒</div><b>Fire Brigade</b><small>101</small>
              <span className="t-status" id="s-fire">Standby</span>
              <a className="call" href="tel:101">📞 Call 101</a>
            </div>
            <div className="tile" id="t-contacts">
              <div className="t-icon">👨‍👩‍👧</div><b>Emergency Contacts</b><small id="contactCount">0 saved</small>
              <span className="t-status" id="s-contacts">Standby</span>
              <button className="call" id="sendAllBtn">💬 WhatsApp all</button>
            </div>
          </div>
          <p className="note" id="dispatchNote">
            Dispatch status is shown for demonstration. In a real emergency, always call <b>112</b>.
          </p>
        </section>

        <div className="two-col">
          <section className="card">
            <div className="card-head">
              <h3>📍 Live Location</h3>
              <span className="badge" id="accBadge">No GPS</span>
            </div>
            <div id="map" />
            <div className="legend">
              <span><i className="dot red" /> SOS location</span>
              <span><i className="dot blue" /> Current location</span>
            </div>
            <div className="grid">
              <div><small>Latitude</small><b id="lat">—</b></div>
              <div><small>Longitude</small><b id="lng">—</b></div>
            </div>
            <a
              id="mapsLink"
              href="https://www.google.com/maps"
              className="btn ghost block disabled"
              target="_blank"
              rel="noopener noreferrer"
            >
              Open in Google Maps
            </a>
          </section>

          <div className="stack">
            <section className="card">
              <div className="card-head"><h3>👥 Emergency Contacts</h3></div>
              <form id="contactForm" className="form" autoComplete="off">
                <input id="cName" type="text" placeholder="Contact name" required maxLength="40" />
                <input
                  id="cNumber"
                  type="tel"
                  placeholder="WhatsApp number (e.g. 9876543210)"
                  required
                  maxLength="16"
                />
                <button type="submit" className="btn primary">Add contact</button>
              </form>
              <ul id="contactList" className="list">
                <li className="empty">No contacts added yet</li>
              </ul>
            </section>

            <section className="card">
              <div className="card-head"><h3>🕒 Alert Details</h3></div>
              <div className="grid">
                <div><small>Last alert</small><b id="time">—</b></div>
                <div><small>Device Wi-Fi</small><b id="rssi">—</b></div>
              </div>
              <h4>Recent alerts</h4>
              <ul id="history" className="list">
                <li className="empty">No history yet</li>
              </ul>
              <button id="testBtn" className="btn ghost block">Run SOS test (no hardware)</button>
            </section>
          </div>
        </div>
      </main>

      <footer>SafeGuard © 2026 · In danger? Call <b>112</b> immediately.</footer>
      <div id="toast" className="toast" />
    </>
  );
}

export default App;
