# Tabata Timer Web App

A beautiful, mobile-optimized Tabata interval training timer web application.

## Features

- ⏱️ **Customizable Intervals**: Set your own work and rest times
- 🔄 **Flexible Rounds**: Choose the number of rounds (1-20)
- 🎨 **Visual Progress**: Circular progress indicator with color-coded phases
- 🔊 **Sound Alerts**: Optional audio beeps for phase transitions
- 📱 **Mobile-First**: Optimized for mobile devices with touch-friendly controls
- 💾 **Settings Persistence**: Your settings are saved locally
- 🎯 **Clean UI**: Modern, gradient-based design

## Usage

1. Open `index.html` in a web browser (works best on mobile devices)
2. Configure your Tabata settings:
   - **Work Time**: Duration of exercise (default: 20 seconds)
   - **Rest Time**: Duration of rest (default: 10 seconds)
   - **Rounds**: Number of work/rest cycles (default: 8)
   - **Sound Alerts**: Toggle audio notifications
3. Click **Start** to begin your Tabata session
4. Use **Pause** to pause/resume, or **Reset** to start over

## How Tabata Works

Tabata is a high-intensity interval training protocol:
- 20 seconds of intense exercise
- 10 seconds of rest
- Repeated for 8 rounds (4 minutes total)

However, you can customize these intervals to fit your training needs!

## Technical Details

- Pure HTML, CSS, and JavaScript (no dependencies)
- Uses Web Audio API for sound alerts
- LocalStorage for settings persistence
- Responsive design with mobile-first approach
- Works offline after initial load

## Browser Support

Works on all modern browsers including:
- Chrome/Edge (mobile & desktop)
- Safari (iOS & macOS)
- Firefox (mobile & desktop)

## Installation

No installation required! Just open `index.html` in your browser. For a better mobile experience, you can:

1. Host it on a web server
2. Add it to your home screen (mobile browsers support this)
3. Use it as a Progressive Web App (PWA)

## Docker Deployment

### Build the Docker image

```bash
docker build -t tabata-timer .
```

### Run the container

```bash
docker run -d -p 8080:80 --name tabata tabata-timer
```

The app will be available at `http://localhost:8080`

### Using Docker Compose

Create a `docker-compose.yml` file:

```yaml
version: '3.8'
services:
  tabata:
    build: .
    ports:
      - "8080:80"
    restart: unless-stopped
```

Then run:

```bash
docker-compose up -d
```

### Production Deployment

For production, you may want to:
- Use a reverse proxy (like Traefik or Nginx) with SSL/TLS
- Map to port 80/443 instead of 8080
- Add health checks
- Use environment variables for configuration

Enjoy your Tabata workouts! 💪

