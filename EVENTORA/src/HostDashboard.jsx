
import { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard, Building2, Plus, Search, MapPin, Users,
  IndianRupee, Pencil, Trash2, Eye, EyeOff, LogOut,
  Sparkles, RefreshCw, X, ArrowRight, CheckCircle2,
  Clock, Menu, CalendarDays, Mail
} from "lucide-react";
import { supabase } from "./lib/supabase";

const emptyVenue = {
  name: "",
  category: "Banquet Hall",
  description: "",
  address: "",
  city: "",
  guest_capacity: "",
  price: "",
  amenities: ""
};

const categories = [
  "Banquet Hall", "Hotel", "Resort", "Garden",
  "Convention Centre", "Restaurant", "Other"
];

const money = value => Number(value || 0).toLocaleString("en-IN");

export default function HostDashboard({ profile, session, onLogout }) {
  const [tab, setTab] = useState("overview");
  const [venues, setVenues] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingVenue, setEditingVenue] = useState(null);
  const [form, setForm] = useState(emptyVenue);
  const [mobileMenu, setMobileMenu] = useState(false);

  // Load venues, booking requests and client information
  const loadVenues = async () => {
    setLoading(true);
    setError("");

    const [venueResult, bookingResult] = await Promise.all([
      supabase.from("venues")
        .select("*")
        .eq("host_id", session.user.id)
        .order("created_at", { ascending: false }),

      supabase.from("venue_bookings")
        .select("*")
        .eq("host_id", session.user.id)
        .order("created_at", { ascending: false })
    ]);

    if (venueResult.error) {
      setError(venueResult.error.message);
      setVenues([]);
    } else {
      setVenues(venueResult.data || []);
    }

    if (bookingResult.error) {
      setError(current => current || bookingResult.error.message);
      setBookings([]);
    } else {
      const bookingRows = bookingResult.data || [];

      const clientIds = [
        ...new Set(bookingRows.map(item => item.client_id))
      ];

      let clientMap = {};

      if (clientIds.length > 0) {
        const { data: clients, error: clientError } =
          await supabase
            .from("profiles")
            .select("id, full_name, email")
            .in("id", clientIds);

        if (clientError) {
          setError(current => current || clientError.message);
        } else {
          clientMap = Object.fromEntries(
            (clients || []).map(client => [
              client.id,
              client
            ])
          );
        }
      }

      setBookings(
        bookingRows.map(booking => ({
          ...booking,
          client: clientMap[booking.client_id] || null
        }))
      );
    }

    setLoading(false);
  };

  useEffect(() => {
    loadVenues();
  }, [session.user.id]);

  const publishedCount = venues.filter(
    venue => venue.status === "published"
  ).length;

  const draftCount = venues.filter(
    venue => venue.status === "draft"
  ).length;

  const totalCapacity = venues.reduce(
    (total, venue) =>
      total + Number(venue.guest_capacity || 0),
    0
  );

  const pendingBookings = bookings.filter(
    booking => booking.status === "pending"
  ).length;

  const filteredVenues = useMemo(() => {
    const term = search.toLowerCase();

    return venues.filter(venue =>
      [
        venue.name,
        venue.category,
        venue.city,
        venue.address
      ].join(" ").toLowerCase().includes(term)
    );
  }, [venues, search]);

  // Update booking status
  const updateBookingStatus = async (booking, status) => {
    setError("");
    setNotice("");

    const { error } = await supabase
      .from("venue_bookings")
      .update({ status })
      .eq("id", booking.id);

    if (error) {
      setError(error.message);
      return;
    }

    await loadVenues();
    setNotice("Booking request " + status + ".");
  };

  // Create venue form
  const openCreateForm = () => {
    setEditingVenue(null);
    setForm(emptyVenue);
    setError("");
    setShowForm(true);
  };

  // Edit venue form
  const openEditForm = venue => {
    setEditingVenue(venue);

    setForm({
      name: venue.name || "",
      category: venue.category || "Banquet Hall",
      description: venue.description || "",
      address: venue.address || "",
      city: venue.city || "",
      guest_capacity: venue.guest_capacity ?? "",
      price: venue.price ?? "",
      amenities: (venue.amenities || []).join(", ")
    });

    setError("");
    setShowForm(true);
  };

  // Save venue
  const saveVenue = async event => {
    event.preventDefault();

    setSaving(true);
    setError("");
    setNotice("");

    const payload = {
      name: form.name.trim(),
      category: form.category,
      description: form.description.trim(),
      address: form.address.trim(),
      city: form.city.trim(),
      guest_capacity: Number(form.guest_capacity),
      price: Number(form.price || 0),
      amenities: form.amenities
        .split(",")
        .map(item => item.trim())
        .filter(Boolean),
      host_id: session.user.id
    };

    const request = editingVenue
      ? supabase.from("venues")
          .update(payload)
          .eq("id", editingVenue.id)
      : supabase.from("venues").insert(payload);

    const { error } = await request;

    if (error) {
      setError(error.message);
      setSaving(false);
      return;
    }

    setShowForm(false);
    setEditingVenue(null);
    setForm(emptyVenue);

    await loadVenues();

    setNotice(
      editingVenue
        ? "Venue updated successfully."
        : "Venue added successfully."
    );

    setSaving(false);
  };

  // Publish or unpublish venue
  const toggleStatus = async venue => {
    setError("");
    setNotice("");

    const nextStatus =
      venue.status === "published"
        ? "draft"
        : "published";

    const { error } = await supabase
      .from("venues")
      .update({ status: nextStatus })
      .eq("id", venue.id);

    if (error) {
      setError(error.message);
      return;
    }

    await loadVenues();

    setNotice(
      nextStatus === "published"
        ? "Venue published successfully."
        : "Venue moved to drafts."
    );
  };

  // Delete venue
  const deleteVenue = async venue => {
    const confirmed = window.confirm(
      `Delete "${venue.name}"? This cannot be undone.`
    );

    if (!confirmed) return;

    setError("");
    setNotice("");

    const { error } = await supabase
      .from("venues")
      .delete()
      .eq("id", venue.id);

    if (error) {
      setError(error.message);
      return;
    }

    await loadVenues();
    setNotice("Venue deleted successfully.");
  };

  const initials = (profile.full_name || "H")
    .charAt(0).toUpperCase();

  return (
    <div className="organizer-app host-app">

      {/* SIDEBAR */}
      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <a href="#" className="brand sidebar-brand">
          EVENTORA<span>.</span>
        </a>

        <div className="sidebar-profile">
          <div className="profile-avatar">{initials}</div>
          <div>
            <strong>{profile.full_name}</strong>
            <span>Venue Host</span>
          </div>
        </div>

        <span className="sidebar-label">YOUR WORKSPACE</span>

        <button
          className={`side-link ${tab === "overview" ? "side-active" : ""}`}
          onClick={() => {
            setTab("overview");
            setMobileMenu(false);
            setNotice("");
          }}
        >
          <LayoutDashboard size={18} /> Overview
        </button>

        <button
          className={`side-link ${tab === "venues" ? "side-active" : ""}`}
          onClick={() => {
            setTab("venues");
            setMobileMenu(false);
            setNotice("");
          }}
        >
          <Building2 size={18} /> My Venues
        </button>

        <button
          className={`side-link ${tab === "bookings" ? "side-active" : ""}`}
          onClick={() => {
            setTab("bookings");
            setMobileMenu(false);
            setNotice("");
            loadVenues();
          }}
        >
          <CalendarDays size={18} /> Booking Requests

          {pendingBookings > 0 && (
            <span className="client-nav-count">
              {pendingBookings}
            </span>
          )}
        </button>

        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <Sparkles size={19} />
            <strong>Showcase your space.</strong>
            <span>
              Connect your venue with people planning memorable events.
            </span>
          </div>

          <button
            className="side-link logout-side"
            onClick={onLogout}
          >
            <LogOut size={18} /> Log out
          </button>
        </div>
      </aside>

      {mobileMenu && (
        <button
          className="mobile-overlay"
          onClick={() => setMobileMenu(false)}
          aria-label="Close menu"
        />
      )}

      {/* MAIN DASHBOARD */}
      <main className="organizer-main">

        <header className="dashboard-topbar">
          <button
            className="mobile-menu-button"
            onClick={() => setMobileMenu(!mobileMenu)}
          >
            <Menu size={21} />
          </button>

          <div>
            <span className="topbar-date">
              EVENTORA · HOST SPACE
            </span>

            <h2>
              {tab === "overview"
                ? "Your Dashboard"
                : tab === "bookings"
                ? "Booking Requests"
                : "My Venues"}
            </h2>
          </div>

          <div className="topbar-actions">
            <span className="topbar-user">
              {profile.full_name}
            </span>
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

          {error && (
            <div className="dashboard-error">{error}</div>
          )}

          {/* OVERVIEW */}
          {tab === "overview" && (
            <>
              <section className="welcome-banner">
                <div>
                  <span className="eyebrow">
                    <Sparkles size={14} /> YOUR HOST SPACE
                  </span>

                  <h1>
                    Welcome back, {profile.full_name?.split(" ")[0]}.
                  </h1>

                  <p>
                    Manage your properties and showcase your venues
                    to potential clients.
                  </p>

                  <button
                    className="primary-button"
                    onClick={openCreateForm}
                  >
                    <Plus size={17} /> Add a venue
                  </button>
                </div>

                <div className="banner-decoration">
                  <Building2 size={100} />
                </div>
              </section>

              <div className="section-heading">
                <div>
                  <span className="section-kicker">
                    YOUR PERFORMANCE
                  </span>
                  <h2>Venue overview</h2>
                </div>

                <button
                  className="text-button"
                  onClick={loadVenues}
                >
                  <RefreshCw size={15} /> Refresh
                </button>
              </div>

              <section className="stats-grid host-stats">
                <div className="stat-card">
                  <div className="stat-icon">
                    <Building2 size={20} />
                  </div>
                  <span>Total venues</span>
                  <strong>{venues.length}</strong>
                  <small>In your workspace</small>
                </div>

                <div className="stat-card">
                  <div className="stat-icon green">
                    <Eye size={20} />
                  </div>
                  <span>Published venues</span>
                  <strong>{publishedCount}</strong>
                  <small>Visible to clients</small>
                </div>

                <div className="stat-card">
                  <div className="stat-icon orange">
                    <Clock size={20} />
                  </div>
                  <span>Draft venues</span>
                  <strong>{draftCount}</strong>
                  <small>Not yet published</small>
                </div>

                <div className="stat-card">
                  <div className="stat-icon purple">
                    <Users size={20} />
                  </div>
                  <span>Total capacity</span>
                  <strong>{money(totalCapacity)}</strong>
                  <small>Combined guest capacity</small>
                </div>
              </section>

              <section className="events-section">
                <div className="section-heading">
                  <div>
                    <span className="section-kicker">
                      RECENT LISTINGS
                    </span>
                    <h2>Recently added venues</h2>
                  </div>

                  <button
                    className="text-button"
                    onClick={() => setTab("venues")}
                  >
                    View all <ArrowRight size={15} />
                  </button>
                </div>

                {loading ? (
                  <div className="empty-events">
                    <RefreshCw className="spin-icon" size={22} />
                    <p>Loading your venues...</p>
                  </div>
                ) : (
                  <div className="host-venue-grid">
                    {venues.slice(0, 3).map(venue => (
                      <HostVenueCard
                        key={venue.id}
                        venue={venue}
                        onEdit={openEditForm}
                        onDelete={deleteVenue}
                        onStatus={toggleStatus}
                      />
                    ))}
                  </div>
                )}

                {!loading && venues.length === 0 && (
                  <div className="empty-events">
                    <div className="empty-icon">
                      <Building2 size={28} />
                    </div>

                    <h3>No venues added yet</h3>
                    <p>
                      Add your first venue to start building your listings.
                    </p>

                    <button
                      className="primary-button"
                      onClick={openCreateForm}
                    >
                      <Plus size={16} /> Add your first venue
                    </button>
                  </div>
                )}
              </section>
            </>
          )}

          {/* BOOKING REQUESTS */}
          {tab === "bookings" && (
            <>
              <div className="events-page-heading">
                <div>
                  <span className="section-kicker">
                    CLIENT REQUESTS
                  </span>

                  <h1>Booking Requests</h1>
                  <p>
                    Review venue requests and respond to clients.
                  </p>
                </div>

                <button
                  className="icon-button"
                  onClick={loadVenues}
                  title="Refresh bookings"
                >
                  <RefreshCw size={17} />
                </button>
              </div>

              {loading ? (
                <div className="empty-events">
                  <RefreshCw className="spin-icon" size={22} />
                  <p>Loading booking requests...</p>
                </div>
              ) : bookings.length ? (
                <div className="client-enquiry-list">

                  {bookings.map(booking => {
                    const venue = venues.find(
                      item => item.id === booking.venue_id
                    );

                    return (
                      <article
                        className="client-enquiry-card"
                        key={booking.id}
                      >
                        <div className="enquiry-icon">
                          <Building2 size={20} />
                        </div>

                        <div className="enquiry-copy">

                          <span className="section-kicker">
                            {venue?.name || "YOUR VENUE"}
                          </span>

                          <h3>{booking.event_name}</h3>

                          <p>
                            <CalendarDays size={14} />
                            {" "}
                            {new Date(
                              booking.event_date + "T00:00:00"
                            ).toLocaleDateString("en-IN")}
                            {" · "}
                            <Users size={14} />
                            {" "}
                            {booking.guest_count} guests
                          </p>

                          {/* CLIENT INFORMATION */}
                          <div className="booking-client-details">
                            <strong>Client information</strong>

                            <p>
                              <Users size={14} />
                              {" "}
                              {booking.client?.full_name ||
                                "Client name unavailable"}
                            </p>

                            <p>
                              <Mail size={14} />
                              {" "}
                              {booking.client?.email ? (
                                <a href={`mailto:${booking.client.email}`}>
                                  {booking.client.email}
                                </a>
                              ) : (
                                "Email unavailable"
                              )}
                            </p>
                          </div>

                          {booking.message && (
                            <p>
                              <strong>Message:</strong>{" "}
                              {booking.message}
                            </p>
                          )}

                          <small>
                            Received{" "}
                            {new Date(booking.created_at)
                              .toLocaleDateString("en-IN")}
                          </small>
                        </div>

                        <div className="host-booking-actions">

                          <span
                            className={`status-pill ${
                              booking.status === "accepted" ||
                              booking.status === "completed"
                                ? "published"
                                : booking.status === "rejected"
                                ? "draft"
                                : "pending"
                            }`}
                          >
                            {booking.status}
                          </span>

                          {booking.status === "pending" && (
                            <>
                              <button
                                className="primary-button"
                                onClick={() =>
                                  updateBookingStatus(
                                    booking,
                                    "accepted"
                                  )
                                }
                              >
                                Accept
                              </button>

                              <button
                                className="secondary-button"
                                onClick={() =>
                                  updateBookingStatus(
                                    booking,
                                    "rejected"
                                  )
                                }
                              >
                                Reject
                              </button>
                            </>
                          )}

                          {booking.status === "accepted" && (
                            <button
                              className="secondary-button"
                              onClick={() =>
                                updateBookingStatus(
                                  booking,
                                  "completed"
                                )
                              }
                            >
                              Mark completed
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="empty-events">
                  <Building2 size={28} />
                  <h3>No booking requests yet</h3>
                  <p>
                    Client venue booking requests will appear here.
                  </p>
                </div>
              )}
            </>
          )}

          {/* MY VENUES */}
          {tab === "venues" && (
            <>
              <div className="events-page-heading">
                <div>
                  <span className="section-kicker">
                    VENUE MANAGEMENT
                  </span>

                  <h1>My Venues</h1>
                  <p>
                    Add, update and publish your venue listings.
                  </p>
                </div>

                <button
                  className="primary-button"
                  onClick={openCreateForm}
                >
                  <Plus size={17} /> Add venue
                </button>
              </div>

              <div className="event-toolbar">
                <div className="search-box">
                  <Search size={17} />

                  <input
                    placeholder="Search by venue name, category or city..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
                </div>

                <button
                  className="icon-button"
                  onClick={loadVenues}
                  title="Refresh venues"
                >
                  <RefreshCw size={17} />
                </button>
              </div>

              {loading ? (
                <div className="empty-events">
                  <RefreshCw className="spin-icon" size={22} />
                  <p>Loading your venues...</p>
                </div>
              ) : filteredVenues.length ? (
                <div className="host-venue-grid">
                  {filteredVenues.map(venue => (
                    <HostVenueCard
                      key={venue.id}
                      venue={venue}
                      onEdit={openEditForm}
                      onDelete={deleteVenue}
                      onStatus={toggleStatus}
                    />
                  ))}
                </div>
              ) : (
                <div className="empty-events">
                  <div className="empty-icon">
                    <Building2 size={28} />
                  </div>

                  <h3>
                    {search
                      ? "No matching venues"
                      : "No venues yet"}
                  </h3>

                  <p>
                    {search
                      ? "Try another search term."
                      : "Add your first venue to get started."}
                  </p>

                  {!search && (
                    <button
                      className="primary-button"
                      onClick={openCreateForm}
                    >
                      <Plus size={16} /> Add venue
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* ADD / EDIT VENUE MODAL */}
      {showForm && (
        <div
          className="modal-backdrop"
          onMouseDown={event => {
            if (event.target === event.currentTarget) {
              setShowForm(false);
            }
          }}
        >
          <div className="event-modal">

            <div className="modal-heading">
              <div>
                <span className="section-kicker">
                  {editingVenue
                    ? "UPDATE LISTING"
                    : "NEW LISTING"}
                </span>

                <h2>
                  {editingVenue
                    ? "Edit venue"
                    : "Add a venue"}
                </h2>

                <p>Enter the details of your venue.</p>
              </div>

              <button
                className="modal-close"
                onClick={() => setShowForm(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form
              className="event-form"
              onSubmit={saveVenue}
            >
              <div className="form-grid">

                <label className="full-field">
                  Venue name *
                  <input
                    required
                    value={form.name}
                    onChange={e =>
                      setForm({
                        ...form,
                        name: e.target.value
                      })
                    }
                    placeholder="e.g. The Grand Palace"
                  />
                </label>

                <label>
                  Venue category *
                  <select
                    required
                    value={form.category}
                    onChange={e =>
                      setForm({
                        ...form,
                        category: e.target.value
                      })
                    }
                  >
                    {categories.map(category => (
                      <option key={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Guest capacity *
                  <input
                    type="number"
                    min="1"
                    required
                    value={form.guest_capacity}
                    onChange={e =>
                      setForm({
                        ...form,
                        guest_capacity: e.target.value
                      })
                    }
                    placeholder="e.g. 500"
                  />
                </label>

                <label className="full-field">
                  Address *
                  <input
                    required
                    value={form.address}
                    onChange={e =>
                      setForm({
                        ...form,
                        address: e.target.value
                      })
                    }
                    placeholder="Full venue address"
                  />
                </label>

                <label>
                  City *
                  <input
                    required
                    value={form.city}
                    onChange={e =>
                      setForm({
                        ...form,
                        city: e.target.value
                      })
                    }
                    placeholder="e.g. Noida"
                  />
                </label>

                <label>
                  Price / booking cost (₹)
                  <input
                    type="number"
                    min="0"
                    value={form.price}
                    onChange={e =>
                      setForm({
                        ...form,
                        price: e.target.value
                      })
                    }
                    placeholder="e.g. 50000"
                  />
                </label>

                <label className="full-field">
                  Amenities
                  <input
                    value={form.amenities}
                    onChange={e =>
                      setForm({
                        ...form,
                        amenities: e.target.value
                      })
                    }
                    placeholder="Parking, Catering, AC, Wi-Fi"
                  />
                  <small>
                    Separate amenities with commas.
                  </small>
                </label>

                <label className="full-field">
                  Description
                  <textarea
                    rows="4"
                    value={form.description}
                    onChange={e =>
                      setForm({
                        ...form,
                        description: e.target.value
                      })
                    }
                    placeholder="Describe your venue..."
                  />
                </label>
              </div>

              {error && (
                <div className="form-message error">
                  {error}
                </div>
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingVenue
                    ? "Save changes"
                    : "Save venue"}

                  {!saving && <ArrowRight size={16} />}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// VENUE CARD COMPONENT
function HostVenueCard({
  venue,
  onEdit,
  onDelete,
  onStatus
}) {
  return (
    <article className="host-venue-card">

      <div className="host-venue-art">
        <span>{venue.category}</span>
        <Building2 size={42} />
      </div>

      <div className="host-venue-body">

        <div className="host-venue-title">
          <h3>{venue.name}</h3>

          <span className={`status-pill ${venue.status}`}>
            {venue.status}
          </span>
        </div>

        <div className="host-venue-meta">
          <span>
            <MapPin size={14} /> {venue.city}
          </span>

          <span>
            <Users size={14} />
            {money(venue.guest_capacity)} guests
          </span>

          <span>
            <IndianRupee size={14} />
            {money(venue.price)}
          </span>
        </div>

        <div className="host-venue-actions">

          <button
            className="event-action"
            onClick={() => onEdit(venue)}
            title="Edit venue"
          >
            <Pencil size={16} />
          </button>

          <button
            className="event-action"
            onClick={() => onStatus(venue)}
            title={
              venue.status === "published"
                ? "Unpublish"
                : "Publish"
            }
          >
            {venue.status === "published"
              ? <EyeOff size={16} />
              : <Eye size={16} />}
          </button>

          <button
            className="event-action danger"
            onClick={() => onDelete(venue)}
            title="Delete venue"
          >
            <Trash2 size={16} />
          </button>

        </div>
      </div>
    </article>
  );
}
