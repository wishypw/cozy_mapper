# 🌎 Cozy Mapper

**Cozy Mapper** is a delightful, "sketchbook-style" travel tracking application. Inspired by the cozy coloring book aesthetic, it allows you to "color in" the countries you've visited using a soft pastel palette.

![Cozy Mapper Screenshot](static/img/favicon_globe.svg) *Note: Replace with actual screenshot after hosting*

## ✨ Features

- **Hand-Drawn Aesthetic**: A wobbly, thick-lined world map that feels like a personal sketchbook.
- **Interactive Coloring**: Click a country to open a "cozy popup" where you can:
    - See the country's **flag** (sourced dynamically from Wikipedia).
    - Access a **Wikipedia link** to learn more.
    - Pick a **pastel color** to mark your visit.
- **Global Theme Switcher**: Change the color of your entire visited map with one click using the global palette.
- **Stats Dashboard**: Track how many countries and continents you've explored.
- **Personalized Experience**: A personalized "Welcome" title that makes the map feel like home.

## 🚀 Getting Started

### Prerequisites

- [Docker](https://www.docker.com/get-started)
- [Docker Compose](https://docs.docker.com/compose/install/)

### Installation & Run

1. Clone the repository:
   ```bash
   git clone https://github.com/YOUR_USERNAME/cozy_mapper.git
   cd cozy_mapper
   ```

2. Start the application using Docker:
   ```bash
   docker-compose up -d --build
   ```

3. Open your browser and navigate to:
   ```
   http://localhost:5000
   ```

## 🛠️ Tech Stack

- **Backend**: Python (Flask), SQLAlchemy, SQLite
- **Frontend**: HTML5, CSS3 (Vanilla), JavaScript (Vanilla), Leaflet.js
- **Icons**: Custom hand-drawn SVGs
- **Deployment**: Docker, Docker Compose

## 🎨 Design Philosophy

The app prioritizes **minimalism** and **warmth**. By using thick lines, soft pastel colors, and asymmetrical "wobbly" UI elements, Cozy Mapper aims to provide a relaxing and mindful way to reflect on your travels.

---
*Created with ❤️ for travelers by travelers.*
