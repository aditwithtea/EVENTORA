import React from "react";
import {
  ArrowRight,
  CalendarDays,
  Users,
  Sparkles,
  Building2,
  Mic2,
  CheckCircle2
} from "lucide-react";
import "./index.css";

const events = [
  {
    title: "Weddings",
    category: "CELEBRATIONS",
    image: "photo-1519741497674-611481863552",
    description: "Make your special day unforgettable."
  },
  {
    title: "Corporate Events",
    category: "PROFESSIONAL",
    image: "photo-1511795409834-ef04bbd61622",
    description: "Professional experiences, perfectly planned."
  },
  {
    title: "Birthdays",
    category: "PARTIES",
    image: "photo-1530103862676-de8c9debad1d",
    description: "Celebrate every moment in style."
  }
];

function App() {
  return (
    <div className="app">
      <nav className="navbar">
        <a href="#home" className="logo" aria-label="EVENTORA home">
          EVENTORA<span>.</span>
        </a>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#events">Explore Events</a>
          <a href="#services">Services</a>
          <a href="#about">About</a>
        </div>

        <div className="nav-actions">
          <a href="#login" className="login">Log in</a>
          <a href="#start" className="nav-button">
            Get Started <ArrowRight size={16} />
          </a>
        </div>
      </nav>

      <main>
        <section className="hero" id="home">
          <div className="hero-content">
            <div className="eyebrow">
              <Sparkles size={15} />
              YOUR EVENTS, OUR EXPERTISE
            </div>

            <h1>
              Every event deserves
              <br />
              a <span>perfect plan.</span>
            </h1>

            <p>
              Discover trusted event organizers, creative hosts
              and beautiful venues. Everything you need to bring
              your vision to life, all in one place.
            </p>

            <div className="hero-buttons">
              <a href="#start" className="primary-button">
                Plan Your Event <ArrowRight size={17} />
              </a>
              <a href="#events" className="secondary-button">
                Explore Events
              </a>
            </div>

            <div className="hero-stats">
              <div><strong>01</strong><span>One platform</span></div>
              <div><strong>04</strong><span>Connected services</span></div>
              <div><strong>∞</strong><span>Possibilities</span></div>
            </div>
          </div>

          <div className="hero-image">
            <img
              src="https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=1100"
              alt="Beautifully decorated event venue"
            />
            <div className="floating-card">
              <div className="floating-icon"><CheckCircle2 size={20} /></div>
              <div>
                <strong>Your event, sorted.</strong>
                <span>From planning to celebration.</span>
              </div>
            </div>
          </div>
        </section>

        <section className="trust-strip" aria-label="Our approach">
          <span>ONE PLATFORM</span><div />
          <span>ENDLESS POSSIBILITIES</span><div />
          <span>EFFORTLESS PLANNING</span>
        </section>

        <section className="section" id="events">
          <div className="section-heading">
            <div>
              <span className="section-label">FIND YOUR OCCASION</span>
              <h2>Every moment has a story.</h2>
              <p>Whatever you're celebrating, let's make it memorable.</p>
            </div>
            <a href="#start" className="text-link">
              Explore all <ArrowRight size={16} />
            </a>
          </div>

          <div className="event-grid">
            {events.map((event) => (
              <article className="event-card" key={event.title}>
                <div className="event-image">
                  <img
                    src={`https://images.unsplash.com/${event.image}?auto=format&fit=crop&w=800&q=85`}
                    alt={event.title}
                    loading="lazy"
                  />
                  <span>{event.category}</span>
                </div>
                <div className="event-info">
                  <h3>{event.title}</h3>
                  <p>{event.description}</p>
                  <a href="#start">
                    Plan this event <ArrowRight size={15} />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="services" id="services">
          <div className="services-intro">
            <span className="section-label">THE EVENTORA EXPERIENCE</span>
            <h2>Everything you need. One destination.</h2>
            <p>
              No more searching across multiple platforms.
              Find the right people and places for your event.
            </p>
          </div>

          <div className="service-grid">
            <div className="service-item">
              <div className="service-icon"><Users /></div>
              <h3>Event Organizers</h3>
              <p>Connect with professionals who bring your vision to life.</p>
            </div>
            <div className="service-item">
              <div className="service-icon"><Mic2 /></div>
              <h3>Professional Hosts</h3>
              <p>Find the perfect host to keep your event engaging.</p>
            </div>
            <div className="service-item">
              <div className="service-icon"><Building2 /></div>
              <h3>Beautiful Venues</h3>
              <p>Discover spaces that match your theme and budget.</p>
            </div>
            <div className="service-item">
              <div className="service-icon"><CalendarDays /></div>
              <h3>Easy Planning</h3>
              <p>Manage enquiries, quotations and bookings in one place.</p>
            </div>
          </div>
        </section>

        <section className="cta" id="start">
          <span className="section-label">LET'S MAKE IT HAPPEN</span>
          <h2>Your next big moment starts here.</h2>
          <p>Tell us what you're planning. We'll help you find the right people.</p>
          <a href="#login" className="primary-button">
            Start Planning <ArrowRight size={17} />
          </a>
        </section>
      </main>

      <footer id="about">
        <a href="#home" className="logo">EVENTORA<span>.</span></a>
        <p>Making every celebration worth remembering.</p>
        <span>© 2026 EVENTORA. All rights reserved.</span>
      </footer>
    </div>
  );
}

export default App;