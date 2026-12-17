
import { useEffect, useState } from "react";
import {
  ArrowRight, CalendarDays, Eye, EyeOff, UserRound,
  BriefcaseBusiness, Mic2, LogOut, Sparkles, LayoutDashboard,
  Plus, Search, MapPin, Users, IndianRupee, Pencil,
  Trash2, X, CheckCircle2, Clock, Menu, RefreshCw
} from "lucide-react";
import { supabase } from "./lib/supabase";
import ClientDashboard from "./ClientDashboard";
import "./index.css";

const roles = [
  { id: "client", name: "Client", description: "I want to plan an event.", icon: UserRound },
  { id: "organizer", name: "Organizer", description: "I want to manage events.", icon: BriefcaseBusiness },
  { id: "host", name: "Host", description: "I want to host events.", icon: Mic2 }
];

const emptyEvent = {
  title: "",
  category: "Wedding",
  theme: "",
  event_date: "",
  venue: "",
  city: "",
  guest_capacity: "",
  budget: "",
  description: ""
};

function App() {
  const [mode, setMode] = useState("signup");
  const [role, setRole] = useState("client");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);

  const [events, setEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [eventError, setEventError] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
  const [searchTerm, setSearchTerm] = useState("");
  const [showEventForm, setShowEventForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [eventForm, setEventForm] = useState(emptyEvent);
  const [savingEvent, setSavingEvent] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);

  useEffect(() => {
    let mounted = true;

    const loadProfile = async (user) => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (!mounted) return;

      if (error) {
        setError("Could not load your profile. Please try again.");
        setProfile(null);
      } else {
        setProfile(data);
      }
    };

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session);

      if (data.session?.user) {
        await loadProfile(data.session.user);
      }

      if (mounted) setCheckingSession(false);
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (!mounted) return;
      setSession(newSession);

      if (!newSession) {
        setProfile(null);
        setEvents([]);
      } else if (event === "SIGNED_IN" || event === "INITIAL_SESSION") {
        setTimeout(() => {
          if (mounted) loadProfile(newSession.user);
        }, 0);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (session && profile?.role === "organizer") {
      loadEvents();
    }
  }, [session, profile]);

  const loadEvents = async () => {
    setEventsLoading(true);
    setEventError("");

    const { data, error } = await supabase
      .from("events")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setEventError(error.message);
    } else {
      setEvents(data || []);
    }

    setEventsLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      if (mode === "signup") {
        if (!fullName.trim()) throw new Error("Please enter your full name.");
        if (password.length < 8) throw new Error("Password must contain at least 8 characters.");

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { full_name: fullName.trim(), role }
          }
        });

        if (error) throw error;

        setMessage(data.session
          ? "Account created successfully!"
          : "Registration successful! Please check your email.");
        setPassword("");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });

        if (error) throw error;
        setMessage("Login successful!");
      }
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setEvents([]);
    setMode("login");
    setMessage("");
    setError("");
  };

  const openNewEvent = () => {
    setEditingEvent(null);
    setEventForm(emptyEvent);
    setEventError("");
    setShowEventForm(true);
  };

  const openEditEvent = (event) => {
    setEditingEvent(event);
    setEventForm({
      title: event.title || "",
      category: event.category || "Wedding",
      theme: event.theme || "",
      event_date: event.event_date || "",
      venue: event.venue || "",
      city: event.city || "",
      guest_capacity: event.guest_capacity ?? "",
      budget: event.budget ?? "",
      description: event.description || ""
    });
    setEventError("");
    setShowEventForm(true);
  };

  const saveEvent = async (e) => {
    e.preventDefault();
    setSavingEvent(true);
    setEventError("");

    const payload = {
      ...eventForm,
      guest_capacity: Number(eventForm.guest_capacity || 0),
      budget: Number(eventForm.budget || 0),
      organizer_id: session.user.id
    };

    const request = editingEvent
      ? supabase.from("events").update(payload).eq("id", editingEvent.id)
      : supabase.from("events").insert(payload);

    const { error } = await request;

    if (error) {
      setEventError(error.message);
      setSavingEvent(false);
      return;
    }

    setShowEventForm(false);
    setEditingEvent(null);
    setEventForm(emptyEvent);
    await loadEvents();
    setSavingEvent(false);
  };

  const changeEventStatus = async (event) => {
    const nextStatus = event.status === "published" ? "draft" : "published";

    const { error } = await supabase
      .from("events")
      .update({ status: nextStatus })
      .eq("id", event.id);

    if (error) {
      setEventError(error.message);
    } else {
      await loadEvents();
    }
  };

  const deleteEvent = async (event) => {
    const confirmed = window.confirm(`Delete "${event.title}"? This cannot be undone.`);
    if (!confirmed) return;

    const { error } = await supabase
      .from("events")
      .delete()
      .eq("id", event.id);

    if (error) {
      setEventError(error.message);
    } else {
      await loadEvents();
    }
  };

  const filteredEvents = events.filter((event) =>
    `${event.title} ${event.category} ${event.city}`
      .toLowerCase()
      .includes(searchTerm.toLowerCase())
  );

  const publishedCount = events.filter((event) => event.status === "published").length;
  const draftCount = events.filter((event) => event.status === "draft").length;
  const totalGuests = events.reduce((sum, event) => sum + Number(event.guest_capacity || 0), 0);

  if (checkingSession) {
    return (
      <div className="loading-screen">
        <span className="brand">EVENTORA<span>.</span></span>
        <p>Preparing your experience...</p>
      </div>
    );
  }

  if (session && profile) {
    if (profile.role === "organizer") {
      return (
        <div className="organizer-app">
          <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
            <a href="#" className="brand sidebar-brand">EVENTORA<span>.</span></a>

            <div className="sidebar-profile">
              <div className="profile-avatar">
                {(profile.full_name || "O").charAt(0).toUpperCase()}
              </div>
              <div>
                <strong>{profile.full_name}</strong>
                <span>Event Organizer</span>
              </div>
            </div>

            <span className="sidebar-label">WORKSPACE</span>

            <button
              className={`side-link ${activeTab === "overview" ? "side-active" : ""}`}
              onClick={() => { setActiveTab("overview"); setMobileMenu(false); }}
            >
              <LayoutDashboard size={18} /> Overview
            </button>

            <button
              className={`side-link ${activeTab === "events" ? "side-active" : ""}`}
              onClick={() => { setActiveTab("events"); setMobileMenu(false); }}
            >
              <CalendarDays size={18} /> My Events
            </button>

            <div className="sidebar-bottom">
              <div className="sidebar-help">
                <Sparkles size={19} />
                <strong>Make every event memorable.</strong>
                <span>Your event workspace, all in one place.</span>
              </div>
              <button className="side-link logout-side" onClick={handleLogout}>
                <LogOut size={18} /> Log out
              </button>
            </div>
          </aside>

          {mobileMenu && (
            <button className="mobile-overlay" onClick={() => setMobileMenu(false)} aria-label="Close menu" />
          )}

          <main className="organizer-main">
            <header className="dashboard-topbar">
              <button className="mobile-menu-button" onClick={() => setMobileMenu(!mobileMenu)}>
                <Menu size={21} />
              </button>
              <div>
                <span className="topbar-date">EVENTORA WORKSPACE</span>
                <h2>{activeTab === "overview" ? "Dashboard" : "My Events"}</h2>
              </div>
              <div className="topbar-actions">
                <span className="topbar-user">{profile.full_name}</span>
                <div className="topbar-avatar">{(profile.full_name || "O").charAt(0).toUpperCase()}</div>
              </div>
            </header>

            <div className="dashboard-content">
              {activeTab === "overview" ? (
                <>
                  <section className="welcome-banner">
                    <div>
                      <span className="eyebrow"><Sparkles size={14} /> YOUR EVENTORA SPACE</span>
                      <h1>Welcome back, {profile.full_name?.split(" ")[0]}.</h1>
                      <p>Let's turn your next big idea into an unforgettable event.</p>
                      <button className="primary-button" onClick={openNewEvent}>
                        <Plus size={17} /> Create an event
                      </button>
                    </div>
                    <div className="banner-decoration"><CalendarDays size={105} /></div>
                  </section>

                  <div className="section-heading">
                    <div>
                      <span className="section-kicker">YOUR PERFORMANCE</span>
                      <h2>Workspace overview</h2>
                    </div>
                    <button className="text-button" onClick={loadEvents}>
                      <RefreshCw size={15} /> Refresh
                    </button>
                  </div>

                  <section className="stats-grid">
                    <div className="stat-card">
                      <div className="stat-icon"><CalendarDays size={20} /></div>
                      <span>Total events</span>
                      <strong>{events.length}</strong>
                      <small>Events in your workspace</small>
                    </div>
                    <div className="stat-card">
                      <div className="stat-icon green"><CheckCircle2 size={20} /></div>
                      <span>Published events</span>
                      <strong>{publishedCount}</strong>
                      <small>Visible to clients</small>
                    </div>
                    <div className="stat-card">
                      <div className="stat-icon orange"><Clock size={20} /></div>
                      <span>Draft events</span>
                      <strong>{draftCount}</strong>
                      <small>Still being planned</small>
                    </div>
                    <div className="stat-card">
                      <div className="stat-icon purple"><Users size={20} /></div>
                      <span>Guest capacity</span>
                      <strong>{totalGuests.toLocaleString("en-IN")}</strong>
                      <small>Combined planned capacity</small>
                    </div>
                  </section>

                  <section className="events-section">
                    <div className="section-heading">
                      <div>
                        <span className="section-kicker">RECENT ACTIVITY</span>
                        <h2>Recent events</h2>
                      </div>
                      <button className="text-button" onClick={() => setActiveTab("events")}>
                        View all <ArrowRight size={15} />
                      </button>
                    </div>
                    <EventList
                      events={events.slice(0, 3)}
                      loading={eventsLoading}
                      onEdit={openEditEvent}
                      onDelete={deleteEvent}
                      onStatus={changeEventStatus}
                      onCreate={openNewEvent}
                    />
                  </section>
                </>
              ) : (
                <>
                  <div className="events-page-heading">
                    <div>
                      <span className="section-kicker">EVENT MANAGEMENT</span>
                      <h1>My Events</h1>
                      <p>Create, manage and publish your events from one place.</p>
                    </div>
                    <button className="primary-button" onClick={openNewEvent}>
                      <Plus size={17} /> Create event
                    </button>
                  </div>

                  <div className="event-toolbar">
                    <div className="search-box">
                      <Search size={17} />
                      <input
                        placeholder="Search events by name, category or city..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>
                    <button className="icon-button" onClick={loadEvents} title="Refresh events">
                      <RefreshCw size={17} />
                    </button>
                  </div>

                  <EventList
                    events={filteredEvents}
                    loading={eventsLoading}
                    onEdit={openEditEvent}
                    onDelete={deleteEvent}
                    onStatus={changeEventStatus}
                    onCreate={openNewEvent}
                  />
                </>
              )}

              {eventError && <div className="dashboard-error">{eventError}</div>}
            </div>
          </main>

          {showEventForm && (
            <div className="modal-backdrop" onMouseDown={(e) => {
              if (e.target === e.currentTarget) setShowEventForm(false);
            }}>
              <div className="event-modal">
                <div className="modal-heading">
                  <div>
                    <span className="section-kicker">{editingEvent ? "UPDATE EVENT" : "NEW EVENT"}</span>
                    <h2>{editingEvent ? "Edit your event" : "Create an event"}</h2>
                    <p>Fill in the details to add an event to your workspace.</p>
                  </div>
                  <button className="modal-close" onClick={() => setShowEventForm(false)}><X size={20} /></button>
                </div>

                <form onSubmit={saveEvent} className="event-form">
                  <div className="form-grid">
                    <label className="full-field">
                      Event name *
                      <input
                        required
                        value={eventForm.title}
                        onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                        placeholder="e.g. Summer Wedding Celebration"
                      />
                    </label>

                    <label>
                      Event category *
                      <select
                        value={eventForm.category}
                        onChange={(e) => setEventForm({ ...eventForm, category: e.target.value })}
                      >
                        <option>Wedding</option>
                        <option>Birthday</option>
                        <option>Corporate</option>
                        <option>Concert</option>
                        <option>College Festival</option>
                        <option>Private Party</option>
                        <option>Other</option>
                      </select>
                    </label>

                    <label>
                      Theme
                      <input
                        value={eventForm.theme}
                        onChange={(e) => setEventForm({ ...eventForm, theme: e.target.value })}
                        placeholder="e.g. Garden, Royal, Minimal"
                      />
                    </label>

                    <label>
                      Event date *
                      <input
                        type="date"
                        required
                        min={new Date().toISOString().split("T")[0]}
                        value={eventForm.event_date}
                        onChange={(e) => setEventForm({ ...eventForm, event_date: e.target.value })}
                      />
                    </label>

                    <label>
                      Guest capacity *
                      <input
                        type="number"
                        min="1"
                        required
                        value={eventForm.guest_capacity}
                        onChange={(e) => setEventForm({ ...eventForm, guest_capacity: e.target.value })}
                        placeholder="e.g. 200"
                      />
                    </label>

                    <label>
                      Venue *
                      <input
                        required
                        value={eventForm.venue}
                        onChange={(e) => setEventForm({ ...eventForm, venue: e.target.value })}
                        placeholder="Venue name"
                      />
                    </label>

                    <label>
                      City *
                      <input
                        required
                        value={eventForm.city}
                        onChange={(e) => setEventForm({ ...eventForm, city: e.target.value })}
                        placeholder="e.g. Noida"
                      />
                    </label>

                    <label className="full-field">
                      Estimated budget (₹)
                      <input
                        type="number"
                        min="0"
                        value={eventForm.budget}
                        onChange={(e) => setEventForm({ ...eventForm, budget: e.target.value })}
                        placeholder="e.g. 150000"
                      />
                    </label>

                    <label className="full-field">
                      Event description
                      <textarea
                        rows="3"
                        value={eventForm.description}
                        onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                        placeholder="Tell us a little about your event..."
                      />
                    </label>
                  </div>

                  {eventError && <div className="form-message error">{eventError}</div>}

                  <div className="modal-actions">
                    <button type="button" className="secondary-button" onClick={() => setShowEventForm(false)}>
                      Cancel
                    </button>
                    <button type="submit" className="primary-button" disabled={savingEvent}>
                      {savingEvent ? "Saving..." : editingEvent ? "Save changes" : "Save event"}
                      {!savingEvent && <ArrowRight size={16} />}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      );
    }

    if (profile.role === "client") {
      return (
        <ClientDashboard
          profile={profile}
          session={session}
          onLogout={handleLogout}
        />
      );
    }

    return (
      <div className="dashboard-screen">
        <nav className="navbar">
          <a href="#" className="brand">EVENTORA<span>.</span></a>
          <button className="logout-button" onClick={handleLogout}><LogOut size={16} /> Logout</button>
        </nav>
        <main className="welcome-dashboard">
          <span className="eyebrow"><Sparkles size={15} /> YOUR EVENTORA SPACE</span>
          <h1>Welcome, {profile.full_name}!</h1>
          <p>You're signed in as a <strong>{profile.role}</strong>.</p>
          <div className="dashboard-card">
            <div className="dashboard-icon"><CalendarDays size={28} /></div>
            <h2>Ready to host unforgettable events?</h2>
            <p>Your host dashboard is the next part of EVENTORA we're building.</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <nav className="navbar">
        <a href="#" className="brand">EVENTORA<span>.</span></a>
        <a href="https://eventora-alpha-ten.vercel.app" className="back-home">
          Main website <ArrowRight size={15} />
        </a>
      </nav>

      <main className="auth-layout">
        <section className="auth-intro">
          <span className="eyebrow"><Sparkles size={15} /> PLAN. CONNECT. CELEBRATE.</span>
          <h1>Great events begin<br />with <span>great connections.</span></h1>
          <p>Find your people, discover beautiful venues and bring your event ideas to life with EVENTORA.</p>
          <div className="intro-feature">
            <CalendarDays size={20} />
            <div>
              <strong>Everything in one place</strong>
              <span>Organizers, hosts and venues, connected.</span>
            </div>
          </div>
        </section>

        <section className="auth-card">
          <div className="auth-heading">
            <span className="section-label">{mode === "signup" ? "CREATE YOUR ACCOUNT" : "WELCOME BACK"}</span>
            <h2>{mode === "signup" ? "Join EVENTORA." : "Sign in."}</h2>
            <p>{mode === "signup" ? "Create an account to get started." : "Enter your details to access your account."}</p>
          </div>

          <div className="mode-switch">
            <button className={mode === "signup" ? "active" : ""} onClick={() => {
              setMode("signup"); setError(""); setMessage("");
            }} type="button">Sign up</button>
            <button className={mode === "login" ? "active" : ""} onClick={() => {
              setMode("login"); setError(""); setMessage("");
            }} type="button">Log in</button>
          </div>

          <form onSubmit={handleSubmit}>
            {mode === "signup" && (
              <>
                <label>Full name</label>
                <input type="text" placeholder="Enter your full name" value={fullName}
                  onChange={(e) => setFullName(e.target.value)} required />

                <label>I want to join as</label>
                <div className="role-options">
                  {roles.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button type="button" key={item.id}
                        className={`role-option ${role === item.id ? "selected" : ""}`}
                        onClick={() => setRole(item.id)}>
                        <Icon size={20} /><strong>{item.name}</strong><span>{item.description}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            <label>Email address</label>
            <input type="email" placeholder="you@example.com" value={email}
              onChange={(e) => setEmail(e.target.value)} required />

            <label>Password</label>
            <div className="password-field">
              <input type={showPassword ? "text" : "password"} placeholder="Minimum 8 characters"
                value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} required />
              <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label="Toggle password visibility">
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>

            {error && <div className="form-message error">{error}</div>}
            {message && <div className="form-message success">{message}</div>}

            <button className="submit-button" type="submit" disabled={loading}>
              {loading ? "Please wait..." : mode === "signup" ? "Create Account" : "Log In"}
              {!loading && <ArrowRight size={17} />}
            </button>
          </form>

          <p className="auth-footer">
            {mode === "signup" ? "Already have an account?" : "Don't have an account?"}{" "}
            <button onClick={() => {
              setMode(mode === "signup" ? "login" : "signup");
              setError(""); setMessage("");
            }} type="button">{mode === "signup" ? "Log in" : "Sign up"}</button>
          </p>
        </section>
      </main>

      <footer className="auth-bottom">© 2026 EVENTORA. Every event deserves a perfect plan.</footer>
    </div>
  );
}

function EventList({ events, loading, onEdit, onDelete, onStatus, onCreate }) {
  if (loading) {
    return <div className="empty-events"><RefreshCw className="spin-icon" size={22} /><p>Loading your events...</p></div>;
  }

  if (!events.length) {
    return (
      <div className="empty-events">
        <div className="empty-icon"><CalendarDays size={30} /></div>
        <h3>No events yet</h3>
        <p>Your event workspace is waiting for its first event.</p>
        <button className="primary-button" onClick={onCreate}><Plus size={16} /> Create your first event</button>
      </div>
    );
  }

  return (
    <div className="event-list">
      {events.map((event) => (
        <article className="event-card" key={event.id}>
          <div className="event-date-box">
            <span>{new Date(`${event.event_date}T00:00:00`).toLocaleDateString("en-IN", { month: "short" })}</span>
            <strong>{new Date(`${event.event_date}T00:00:00`).getDate()}</strong>
          </div>

          <div className="event-details">
            <div className="event-title-row">
              <h3>{event.title}</h3>
              <span className={`status-pill ${event.status}`}>{event.status}</span>
            </div>
            <span className="event-category">{event.category}{event.theme ? ` · ${event.theme}` : ""}</span>
            <div className="event-meta">
              <span><MapPin size={14} /> {event.venue}, {event.city}</span>
              <span><Users size={14} /> {Number(event.guest_capacity || 0).toLocaleString("en-IN")} guests</span>
              <span><IndianRupee size={14} /> {Number(event.budget || 0).toLocaleString("en-IN")}</span>
            </div>
          </div>

          <div className="event-actions">
            <button className="event-action" onClick={() => onEdit(event)} title="Edit event"><Pencil size={16} /></button>
            <button className="event-action" onClick={() => onStatus(event)} title={event.status === "published" ? "Unpublish" : "Publish"}>
              {event.status === "published" ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
            <button className="event-action danger" onClick={() => onDelete(event)} title="Delete event"><Trash2 size={16} /></button>
          </div>
        </article>
      ))}
    </div>
  );
}

export default App;
