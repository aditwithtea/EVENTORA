
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight, CalendarDays, Search, MapPin, Users, IndianRupee,
  LogOut, Sparkles, LayoutDashboard, Compass, MessageSquareText,
  RefreshCw, X, Send, Clock, CheckCircle2, ChevronRight,
  Building2, Star, Check
} from "lucide-react";
import { supabase } from "./lib/supabase";

const categories = [
  "All", "Wedding", "Birthday", "Corporate",
  "Concert", "College Festival", "Private Party", "Other"
];

const venueCategories = [
  "All", "Banquet Hall", "Hotel", "Resort",
  "Garden", "Convention Centre", "Restaurant", "Other"
];

const formatDate = value => value
  ? new Date(value + "T00:00:00").toLocaleDateString("en-IN", {
      day: "numeric", month: "long", year: "numeric"
    })
  : "Date to be announced";

const money = value => Number(value || 0).toLocaleString("en-IN");

export default function ClientDashboard({ profile, session, onLogout }) {
  const [tab, setTab] = useState("overview");
  const [events, setEvents] = useState([]);
  const [venues, setVenues] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [venueCategory, setVenueCategory] = useState("All");
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [selectedVenue, setSelectedVenue] = useState(null);
  const [enquiryEvent, setEnquiryEvent] = useState(null);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");

  const [bookingVenue, setBookingVenue] = useState(null);
  const [bookingEventName, setBookingEventName] = useState("");
  const [bookingDate, setBookingDate] = useState("");
  const [bookingGuests, setBookingGuests] = useState("");
  const [bookingMessage, setBookingMessage] = useState("");

  const loadDashboard = async () => {
    setLoading(true);
    setError("");

    const [
      eventResult,
      venueResult,
      enquiryResult,
      bookingResult
    ] = await Promise.all([
      supabase.from("events")
        .select("*")
        .eq("status", "published")
        .order("event_date", { ascending: true }),

      supabase.from("venues")
        .select("*")
        .eq("status", "published")
        .order("created_at", { ascending: false }),

      supabase.from("enquiries")
        .select("*")
        .eq("client_id", session.user.id)
        .order("created_at", { ascending: false }),

      supabase.from("venue_bookings")
        .select("*")
        .eq("client_id", session.user.id)
        .order("created_at", { ascending: false })
    ]);

    if (eventResult.error) {
      setError(eventResult.error.message);
    } else {
      setEvents(eventResult.data || []);
    }

    if (venueResult.error) {
      setError(current => current || venueResult.error.message);
    } else {
      setVenues(venueResult.data || []);
    }

    if (enquiryResult.error) {
      setError(current => current || enquiryResult.error.message);
    } else {
      setEnquiries(enquiryResult.data || []);
    }

    if (bookingResult.error) {
      setError(current => current || bookingResult.error.message);
    } else {
      setBookings(bookingResult.data || []);
    }

    setLoading(false);
  };

  useEffect(() => {
    loadDashboard();
  }, [session.user.id]);

  const filteredEvents = useMemo(() => {
    return events.filter(event => {
      const searchable = [
        event.title,
        event.category,
        event.theme || "",
        event.city,
        event.venue
      ].join(" ").toLowerCase();

      return searchable.includes(search.toLowerCase()) &&
        (category === "All" || event.category === category);
    });
  }, [events, search, category]);

  const filteredVenues = useMemo(() => {
    return venues.filter(venue => {
      const searchable = [
        venue.name,
        venue.category,
        venue.city,
        venue.address,
        ...(Array.isArray(venue.amenities) ? venue.amenities : [])
      ].join(" ").toLowerCase();

      return searchable.includes(search.toLowerCase()) &&
        (venueCategory === "All" || venue.category === venueCategory);
    });
  }, [venues, search, venueCategory]);

  const sendEnquiry = async e => {
    e.preventDefault();
    if (!enquiryEvent) return;

    setSending(true);
    setError("");

    const { error: insertError } = await supabase
      .from("enquiries")
      .insert({
        client_id: session.user.id,
        organizer_id: enquiryEvent.organizer_id,
        event_id: enquiryEvent.id,
        subject: subject.trim(),
        message: message.trim()
      });

    if (insertError) {
      setError(insertError.message);
    } else {
      setEnquiryEvent(null);
      setSubject("");
      setMessage("");
      setNotice("Your enquiry has been sent to the organizer.");
      setTab("enquiries");
      await loadDashboard();
    }

    setSending(false);
  };

  const sendVenueBooking = async e => {
    e.preventDefault();
    if (!bookingVenue) return;

    setSending(true);
    setError("");

    const { error: insertError } = await supabase
      .from("venue_bookings")
      .insert({
        client_id: session.user.id,
        host_id: bookingVenue.host_id,
        venue_id: bookingVenue.id,
        event_name: bookingEventName.trim(),
        event_date: bookingDate,
        guest_count: Number(bookingGuests),
        message: bookingMessage.trim()
      });

    if (insertError) {
      setError(insertError.message);
    } else {
      setBookingVenue(null);
      setSelectedVenue(null);
      setBookingEventName("");
      setBookingDate("");
      setBookingGuests("");
      setBookingMessage("");
      setNotice("Your venue booking request has been sent to the host.");
      setTab("bookings");
      await loadDashboard();
    }

    setSending(false);
  };

  const initials = (profile.full_name || "C").charAt(0).toUpperCase();
  const pendingCount = enquiries.filter(item => item.status === "pending").length;

  return (
    <div className="organizer-app client-app">
      <aside className="sidebar">
        <a href="#" className="brand sidebar-brand">
          EVENTORA<span>.</span>
        </a>

        <div className="sidebar-profile">
          <div className="profile-avatar">{initials}</div>
          <div>
            <strong>{profile.full_name}</strong>
            <span>Event Client</span>
          </div>
        </div>

        <span className="sidebar-label">YOUR SPACE</span>

        <button
          className={`side-link ${tab === "overview" ? "side-active" : ""}`}
          onClick={() => { setTab("overview"); setNotice(""); setError(""); }}
        >
          <LayoutDashboard size={18} /> Overview
        </button>

        <button
          className={`side-link ${tab === "discover" ? "side-active" : ""}`}
          onClick={() => { setTab("discover"); setNotice(""); setError(""); }}
        >
          <Compass size={18} /> Discover Events
        </button>

        <button
          className={`side-link ${tab === "venues" ? "side-active" : ""}`}
          onClick={() => { setTab("venues"); setNotice(""); setError(""); }}
        >
          <Building2 size={18} /> Discover Venues
        </button>

        <button
          className={`side-link ${tab === "enquiries" ? "side-active" : ""}`}
          onClick={() => { setTab("enquiries"); setNotice(""); setError(""); }}
        >
          <MessageSquareText size={18} /> My Enquiries
          {pendingCount > 0 && (
            <span className="client-nav-count">{pendingCount}</span>
          )}
        </button>

        <button
          className={`side-link ${tab === "bookings" ? "side-active" : ""}`}
          onClick={() => {
            setTab("bookings");
            setNotice("");
            setError("");
            loadDashboard();
          }}
        >
          <Building2 size={18} /> My Venue Bookings
          {bookings.filter(item => item.status === "pending").length > 0 && (
            <span className="client-nav-count">
              {bookings.filter(item => item.status === "pending").length}
            </span>
          )}
        </button>

        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <Sparkles size={19} />
            <strong>Your next celebration starts here.</strong>
            <span>Discover events and beautiful venues.</span>
          </div>

          <button className="side-link logout-side" onClick={onLogout}>
            <LogOut size={18} /> Log out
          </button>
        </div>
      </aside>

      <main className="organizer-main">
        <header className="dashboard-topbar">
          <div>
            <span className="topbar-date">EVENTORA · CLIENT SPACE</span>
            <h2>
              {tab === "overview" ? "Your Dashboard" :
               tab === "discover" ? "Discover Events" :
               tab === "venues" ? "Discover Venues" :
               tab === "bookings" ? "My Venue Bookings" : "My Enquiries"}
            </h2>
          </div>

          <div className="topbar-actions">
            <span className="topbar-user">{profile.full_name}</span>
            <div className="topbar-avatar">{initials}</div>
          </div>
        </header>

        <div className="dashboard-content">
          {notice && (
            <div className="client-notice">
              <CheckCircle2 size={17} />
              {notice}
              <button onClick={() => setNotice("")}>
                <X size={15} />
              </button>
            </div>
          )}

          {error && <div className="dashboard-error">{error}</div>}

          {tab === "overview" && (
            <>
              <section className="welcome-banner client-welcome">
                <div>
                  <span className="eyebrow">
                    <Sparkles size={14} /> YOUR EVENTORA SPACE
                  </span>

                  <h1>Welcome, {profile.full_name?.split(" ")[0]}.</h1>

                  <p>
                    Find the right event, explore beautiful venues and
                    connect with event organizers.
                  </p>

                  <button
                    className="primary-button"
                    onClick={() => setTab("discover")}
                  >
                    <Compass size={16} /> Explore events
                  </button>
                </div>

                <div className="banner-decoration">
                  <Sparkles size={100} />
                </div>
              </section>

              <section className="stats-grid client-stats">
                <div className="stat-card">
                  <div className="stat-icon">
                    <CalendarDays size={20} />
                  </div>
                  <span>Available events</span>
                  <strong>{events.length}</strong>
                  <small>Published by organizers</small>
                </div>

                <div className="stat-card">
                  <div className="stat-icon green">
                    <Building2 size={20} />
                  </div>
                  <span>Available venues</span>
                  <strong>{venues.length}</strong>
                  <small>Published by venue hosts</small>
                </div>

                <div className="stat-card">
                  <div className="stat-icon orange">
                    <MessageSquareText size={20} />
                  </div>
                  <span>My enquiries</span>
                  <strong>{enquiries.length}</strong>
                  <small>Connections you've started</small>
                </div>

                <div className="stat-card">
                  <div className="stat-icon purple">
                    <Clock size={20} />
                  </div>
                  <span>Awaiting response</span>
                  <strong>{pendingCount}</strong>
                  <small>Pending organizer replies</small>
                </div>
              </section>

              <div className="section-heading">
                <div>
                  <span className="section-kicker">HANDPICKED FOR DISCOVERY</span>
                  <h2>Recently published events</h2>
                </div>

                <button className="text-button" onClick={() => setTab("discover")}>
                  Explore all <ArrowRight size={15} />
                </button>
              </div>

              {loading ? (
                <div className="empty-events">
                  <RefreshCw className="spin-icon" size={22} />
                  <p>Finding events...</p>
                </div>
              ) : (
                <div className="client-event-grid">
                  {events.slice(0, 3).map(event => (
                    <ClientEventCard
                      key={event.id}
                      event={event}
                      onView={setSelectedEvent}
                    />
                  ))}
                </div>
              )}

              <div className="section-heading" style={{ marginTop: 38 }}>
                <div>
                  <span className="section-kicker">EXPLORE LOCATIONS</span>
                  <h2>Recently published venues</h2>
                </div>

                <button className="text-button" onClick={() => setTab("venues")}>
                  Explore venues <ArrowRight size={15} />
                </button>
              </div>

              {loading ? (
                <div className="empty-events">
                  <RefreshCw className="spin-icon" size={22} />
                  <p>Finding venues...</p>
                </div>
              ) : venues.length ? (
                <div className="client-event-grid">
                  {venues.slice(0, 3).map(venue => (
                    <ClientVenueCard
                      key={venue.id}
                      venue={venue}
                      onView={setSelectedVenue}
                    />
                  ))}
                </div>
              ) : (
                <div className="empty-events">
                  <Building2 size={27} />
                  <h3>No venues published yet</h3>
                  <p>Published venue listings will appear here.</p>
                </div>
              )}
            </>
          )}

          {tab === "discover" && (
            <>
              <div className="events-page-heading">
                <div>
                  <span className="section-kicker">FIND YOUR NEXT EXPERIENCE</span>
                  <h1>Discover Events</h1>
                  <p>Explore events shared by EVENTORA organizers.</p>
                </div>

                <button className="icon-button" onClick={loadDashboard} title="Refresh">
                  <RefreshCw size={17} />
                </button>
              </div>

              <div className="event-toolbar">
                <div className="search-box">
                  <Search size={17} />
                  <input
                    placeholder="Search by event, theme, venue or city..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
                </div>
              </div>

              <div className="client-category-row">
                {categories.map(item => (
                  <button
                    key={item}
                    className={category === item ? "category-chip selected" : "category-chip"}
                    onClick={() => setCategory(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>

              {loading ? (
                <div className="empty-events">
                  <RefreshCw className="spin-icon" size={22} />
                  <p>Loading events...</p>
                </div>
              ) : filteredEvents.length ? (
                <div className="client-event-grid">
                  {filteredEvents.map(event => (
                    <ClientEventCard
                      key={event.id}
                      event={event}
                      onView={setSelectedEvent}
                    />
                  ))}
                </div>
              ) : (
                <div className="empty-events">
                  <CalendarDays size={28} />
                  <h3>No events found</h3>
                  <p>Try another search or category.</p>
                </div>
              )}
            </>
          )}

          {tab === "venues" && (
            <>
              <div className="events-page-heading">
                <div>
                  <span className="section-kicker">FIND YOUR PERFECT SPACE</span>
                  <h1>Discover Venues</h1>
                  <p>Explore venues listed by EVENTORA hosts.</p>
                </div>

                <button className="icon-button" onClick={loadDashboard} title="Refresh venues">
                  <RefreshCw size={17} />
                </button>
              </div>

              <div className="event-toolbar">
                <div className="search-box">
                  <Search size={17} />
                  <input
                    placeholder="Search venue name, category, city or amenities..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
                </div>
              </div>

              <div className="client-category-row">
                {venueCategories.map(item => (
                  <button
                    key={item}
                    className={venueCategory === item ? "category-chip selected" : "category-chip"}
                    onClick={() => setVenueCategory(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>

              {loading ? (
                <div className="empty-events">
                  <RefreshCw className="spin-icon" size={22} />
                  <p>Loading venues...</p>
                </div>
              ) : filteredVenues.length ? (
                <div className="client-event-grid">
                  {filteredVenues.map(venue => (
                    <ClientVenueCard
                      key={venue.id}
                      venue={venue}
                      onView={setSelectedVenue}
                    />
                  ))}
                </div>
              ) : (
                <div className="empty-events">
                  <Building2 size={28} />
                  <h3>No venues found</h3>
                  <p>Try another search or category.</p>
                </div>
              )}
            </>
          )}

          {tab === "bookings" && (
            <>
              <div className="events-page-heading">
                <div>
                  <span className="section-kicker">YOUR VENUE REQUESTS</span>
                  <h1>My Venue Bookings</h1>
                  <p>Track booking requests sent to venue hosts.</p>
                </div>

                <button className="icon-button" onClick={loadDashboard} title="Refresh bookings">
                  <RefreshCw size={17} />
                </button>
              </div>

              {loading ? (
                <div className="empty-events">
                  <RefreshCw className="spin-icon" size={22} />
                  <p>Loading bookings...</p>
                </div>
              ) : bookings.length ? (
                <div className="client-enquiry-list">
                  {bookings.map(item => {
                    const venue = venues.find(entry => entry.id === item.venue_id);

                    return (
                      <article className="client-enquiry-card" key={item.id}>
                        <div className="enquiry-icon">
                          <Building2 size={20} />
                        </div>

                        <div className="enquiry-copy">
                          <span className="section-kicker">
                            {venue?.name || "VENUE BOOKING"}
                          </span>
                          <h3>{item.event_name}</h3>
                          <p>
                            {formatDate(item.event_date)} · {money(item.guest_count)} guests
                          </p>
                          {item.message && <p>{item.message}</p>}
                          <small>
                            Requested {new Date(item.created_at).toLocaleDateString("en-IN")}
                          </small>
                        </div>

                        <span className={`status-pill ${
                          item.status === "accepted" || item.status === "completed"
                            ? "published"
                            : item.status === "rejected" ? "draft" : "pending"
                        }`}>
                          {item.status}
                        </span>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="empty-events">
                  <Building2 size={28} />
                  <h3>No booking requests yet</h3>
                  <p>Explore venues and send your first booking request.</p>
                  <button className="primary-button" onClick={() => setTab("venues")}>
                    <Compass size={16} /> Discover venues
                  </button>
                </div>
              )}
            </>
          )}

          {tab === "enquiries" && (
            <>
              <div className="events-page-heading">
                <div>
                  <span className="section-kicker">YOUR CONNECTIONS</span>
                  <h1>My Enquiries</h1>
                  <p>Track the messages you've sent to event organizers.</p>
                </div>

                <button className="icon-button" onClick={loadDashboard} title="Refresh">
                  <RefreshCw size={17} />
                </button>
              </div>

              {loading ? (
                <div className="empty-events">
                  <RefreshCw className="spin-icon" size={22} />
                  <p>Loading enquiries...</p>
                </div>
              ) : enquiries.length ? (
                <div className="client-enquiry-list">
                  {enquiries.map(item => {
                    const event = events.find(entry => entry.id === item.event_id);

                    return (
                      <article className="client-enquiry-card" key={item.id}>
                        <div className="enquiry-icon">
                          <MessageSquareText size={20} />
                        </div>

                        <div className="enquiry-copy">
                          <span className="section-kicker">
                            {event?.title || "EVENT ENQUIRY"}
                          </span>
                          <h3>{item.subject}</h3>
                          <p>{item.message}</p>
                          <small>
                            Sent {new Date(item.created_at).toLocaleDateString("en-IN")}
                          </small>
                        </div>

                        <span className={`status-pill ${
                          item.status === "accepted" || item.status === "completed"
                            ? "published"
                            : item.status === "rejected" ? "draft" : "pending"
                        }`}>
                          {item.status}
                        </span>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="empty-events">
                  <MessageSquareText size={28} />
                  <h3>No enquiries yet</h3>
                  <p>Contact an organizer to start a conversation.</p>
                  <button className="primary-button" onClick={() => setTab("discover")}>
                    <Compass size={16} /> Discover events
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {selectedEvent && (
        <div className="modal-backdrop" onMouseDown={e => {
          if (e.target === e.currentTarget) setSelectedEvent(null);
        }}>
          <div className="event-modal client-detail-modal">
            <div className="modal-heading">
              <div>
                <span className="section-kicker">EVENT DETAILS</span>
                <h2>{selectedEvent.title}</h2>
                <p>
                  {selectedEvent.category}
                  {selectedEvent.theme ? " · " + selectedEvent.theme : ""}
                </p>
              </div>

              <button className="modal-close" onClick={() => setSelectedEvent(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="client-detail-meta">
              <span><CalendarDays size={16} /> {formatDate(selectedEvent.event_date)}</span>
              <span><MapPin size={16} /> {selectedEvent.venue}, {selectedEvent.city}</span>
              <span><Users size={16} /> {money(selectedEvent.guest_capacity)} guests</span>
              <span><IndianRupee size={16} /> {money(selectedEvent.budget)} estimated budget</span>
            </div>

            <p className="client-description">
              {selectedEvent.description || "The organizer has not added a description yet."}
            </p>

            <div className="modal-actions">
              <button className="secondary-button" onClick={() => setSelectedEvent(null)}>
                Close
              </button>

              <button className="primary-button" onClick={() => {
                setEnquiryEvent(selectedEvent);
                setSelectedEvent(null);
                setSubject("Enquiry about " + selectedEvent.title);
              }}>
                Contact organizer <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedVenue && (
        <div className="modal-backdrop" onMouseDown={e => {
          if (e.target === e.currentTarget) setSelectedVenue(null);
        }}>
          <div className="event-modal client-detail-modal">
            <div className="modal-heading">
              <div>
                <span className="section-kicker">VENUE DETAILS</span>
                <h2>{selectedVenue.name}</h2>
                <p>{selectedVenue.category}</p>
              </div>

              <button className="modal-close" onClick={() => setSelectedVenue(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="client-detail-meta">
              <span><MapPin size={16} /> {selectedVenue.address}, {selectedVenue.city}</span>
              <span><Users size={16} /> {money(selectedVenue.guest_capacity)} guests</span>
              <span><IndianRupee size={16} /> ₹{money(selectedVenue.price)} booking cost</span>
            </div>

            <p className="client-description">
              {selectedVenue.description || "The host has not added a description yet."}
            </p>

            {Array.isArray(selectedVenue.amenities) && selectedVenue.amenities.length > 0 && (
              <div className="venue-amenities">
                <h3>Available amenities</h3>
                <div className="venue-amenity-list">
                  {selectedVenue.amenities.map((amenity, index) => (
                    <span key={index}><Check size={14} /> {amenity}</span>
                  ))}
                </div>
              </div>
            )}

            <div className="modal-actions">
              <button className="secondary-button" onClick={() => setSelectedVenue(null)}>
                Close
              </button>

              <button
                className="primary-button"
                onClick={() => {
                  setBookingVenue(selectedVenue);
                  setBookingGuests(String(selectedVenue.guest_capacity || ""));
                }}
              >
                Book this venue <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      {bookingVenue && (
        <div className="modal-backdrop" onMouseDown={e => {
          if (e.target === e.currentTarget) setBookingVenue(null);
        }}>
          <div className="event-modal client-detail-modal">
            <div className="modal-heading">
              <div>
                <span className="section-kicker">VENUE BOOKING REQUEST</span>
                <h2>Request {bookingVenue.name}</h2>
                <p>Your request will be sent to the venue host for approval.</p>
              </div>

              <button className="modal-close" onClick={() => setBookingVenue(null)}>
                <X size={20} />
              </button>
            </div>

            <form className="event-form" onSubmit={sendVenueBooking}>
              <div className="form-grid">
                <label className="full-field">
                  Event name / occasion *
                  <input
                    required
                    value={bookingEventName}
                    onChange={e => setBookingEventName(e.target.value)}
                    placeholder="e.g. Wedding reception"
                  />
                </label>

                <label>
                  Preferred date *
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().slice(0, 10)}
                    value={bookingDate}
                    onChange={e => setBookingDate(e.target.value)}
                  />
                </label>

                <label>
                  Number of guests *
                  <input
                    type="number"
                    required
                    min="1"
                    max={bookingVenue.guest_capacity || undefined}
                    value={bookingGuests}
                    onChange={e => setBookingGuests(e.target.value)}
                    placeholder="Expected guests"
                  />
                  <small>
                    Venue capacity: {money(bookingVenue.guest_capacity)} guests.
                  </small>
                </label>

                <label className="full-field">
                  Additional message
                  <textarea
                    rows="4"
                    value={bookingMessage}
                    onChange={e => setBookingMessage(e.target.value)}
                    placeholder="Share any requirements with the host..."
                  />
                </label>
              </div>

              {error && <div className="form-message error">{error}</div>}

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setBookingVenue(null)}
                >
                  Cancel
                </button>

                <button className="primary-button" type="submit" disabled={sending}>
                  {sending ? "Sending..." : "Send booking request"}
                  <Send size={15} />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {enquiryEvent && (
        <div className="modal-backdrop" onMouseDown={e => {
          if (e.target === e.currentTarget) setEnquiryEvent(null);
        }}>
          <div className="event-modal client-detail-modal">
            <div className="modal-heading">
              <div>
                <span className="section-kicker">GET IN TOUCH</span>
                <h2>Contact organizer</h2>
                <p>Send a message about {enquiryEvent.title}.</p>
              </div>

              <button className="modal-close" onClick={() => setEnquiryEvent(null)}>
                <X size={20} />
              </button>
            </div>

            <form className="event-form" onSubmit={sendEnquiry}>
              <div className="form-grid">
                <label className="full-field">
                  Subject *
                  <input
                    required
                    value={subject}
                    onChange={e => setSubject(e.target.value)}
                    placeholder="What would you like to know?"
                  />
                </label>

                <label className="full-field">
                  Your message *
                  <textarea
                    required
                    rows="5"
                    value={message}
                    onChange={e => setMessage(e.target.value)}
                    placeholder="Write your enquiry..."
                  />
                </label>
              </div>

              {error && <div className="form-message error">{error}</div>}

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setEnquiryEvent(null)}
                >
                  Cancel
                </button>

                <button className="primary-button" type="submit" disabled={sending}>
                  {sending ? "Sending..." : "Send enquiry"}
                  <Send size={15} />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function ClientEventCard({ event, onView }) {
  return (
    <article className="client-event-card">
      <div className="client-event-art">
        <span>{event.category}</span>
        <CalendarDays size={42} />
      </div>

      <div className="client-event-body">
        <span className="section-kicker">{event.theme || event.category}</span>
        <h3>{event.title}</h3>

        <div className="client-card-meta">
          <span><CalendarDays size={14} /> {formatDate(event.event_date)}</span>
          <span><MapPin size={14} /> {event.venue}, {event.city}</span>
        </div>

        <div className="client-card-footer">
          <span><Users size={14} /> {money(event.guest_capacity)} guests</span>
          <button className="text-button" onClick={() => onView(event)}>
            View details <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </article>
  );
}

function ClientVenueCard({ venue, onView }) {
  const amenities = Array.isArray(venue.amenities) ? venue.amenities : [];

  return (
    <article className="client-event-card client-venue-card">
      <div className="client-event-art client-venue-art">
        <span>{venue.category}</span>
        <Building2 size={44} />
      </div>

      <div className="client-event-body">
        <span className="section-kicker">{venue.city}</span>
        <h3>{venue.name}</h3>

        <div className="client-card-meta">
          <span><MapPin size={14} /> {venue.address}, {venue.city}</span>
          <span><Users size={14} /> {money(venue.guest_capacity)} guests</span>
          <span><IndianRupee size={14} /> ₹{money(venue.price)}</span>
        </div>

        <div className="venue-card-amenities">
          {amenities.slice(0, 3).map((amenity, index) => (
            <span key={index}>{amenity}</span>
          ))}
          {amenities.length > 3 && <span>+{amenities.length - 3} more</span>}
        </div>

        <div className="client-card-footer">
          <span><Star size={14} /> Venue listing</span>
          <button className="text-button" onClick={() => onView(venue)}>
            View details <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </article>
  );
}
