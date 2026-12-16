import { useState, useEffect } from 'react';
import './App.css';

function getWeatherMeta(code) {
  if (code === 0) return { label: 'Clear sky', icon: '☀️' };
  if ([1, 2, 3].includes(code)) return { label: 'Partly cloudy', icon: '⛅' };
  if ([45, 48].includes(code)) return { label: 'Foggy', icon: '🌫️' };
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code))
    return { label: 'Rainy', icon: '🌧️' };
  if ([71, 73, 75, 85, 86].includes(code))
    return { label: 'Snowfall', icon: '❄️' };
  if ([95, 96, 99].includes(code))
    return { label: 'Thunderstorm', icon: '⛈️' };
  return { label: 'Moderate weather', icon: '🌤️' };
}

function formatClockTime(isoString) {
  if (!isoString || !isoString.includes('T')) return '--:--';
  return isoString.split('T')[1];
}

function App() {
  const [cityInput, setCityInput] = useState('Kolkata');
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchWeather = async (cityName) => {
    const trimmedCity = cityName.trim();
    if (!trimmedCity) {
      setError('Please enter a city name.');
      setWeather(null);
      return;
    }

    setLoading(true);
    setError('');

    try {
      // 1. Get city coordinates
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          trimmedCity
        )}&count=1&language=en&format=json`
      );
      const geoData = await geoRes.json();

      if (!geoRes.ok || !geoData.results || geoData.results.length === 0) {
        throw new Error('City not found. Please check the spelling and try again.');
      }

      const place = geoData.results[0];

      // 2. Fetch live weather + sunrise & sunset
      const weatherRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=sunrise,sunset&timezone=auto`
      );
      const weatherData = await weatherRes.json();

      if (!weatherRes.ok || !weatherData.current) {
        throw new Error('Unable to fetch weather details right now.');
      }

      const meta = getWeatherMeta(weatherData.current.weather_code);

      setWeather({
        city: place.name,
        country: place.country || '',
        temp: weatherData.current.temperature_2m,
        feelsLike: weatherData.current.apparent_temperature,
        humidity: weatherData.current.relative_humidity_2m,
        windSpeed: weatherData.current.wind_speed_10m,
        condition: meta.label,
        icon: meta.icon,
        sunrise: formatClockTime(weatherData.daily?.sunrise?.[0]),
        sunset: formatClockTime(weatherData.daily?.sunset?.[0]),
      });
    } catch (err) {
      setWeather(null);
      setError(err.message || 'Something went wrong while fetching weather data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeather('Kolkata');
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchWeather(cityInput);
  };

  return (
    <div className="weather-app">
      <header className="weather-header">
        <h1>Weather Dashboard</h1>
        <p>Live weather updates by city</p>
      </header>

      <main className="weather-main">
        <form onSubmit={handleSearch} className="search-form">
          <input
            type="text"
            placeholder="Search by city (e.g., Kolkata, Delhi, London)..."
            value={cityInput}
            onChange={(e) => setCityInput(e.target.value)}
            aria-label="City name"
          />
          <button type="submit" disabled={loading}>
            {loading ? 'Searching...' : 'Search'}
          </button>
        </form>

        {loading && (
          <div className="status-box loading-box">
            <div className="spinner" aria-hidden="true"></div>
            <p>Fetching latest weather data...</p>
          </div>
        )}

        {!loading && error && (
          <div className="status-box error-box" role="alert">
            <h3>Error</h3>
            <p>{error}</p>
          </div>
        )}

        {!loading && !error && weather && (
          <section className="weather-card">
            <div className="weather-top">
              <div>
                <h2>
                  {weather.city}
                  {weather.country ? `, ${weather.country}` : ''}
                </h2>
                <p className="condition-text">{weather.condition}</p>
              </div>

              <div className="temp-icon-group">
                <span className="weather-icon" style={{ fontSize: '3rem' }}>
                  {weather.icon}
                </span>
                <span className="temperature">
                  {Math.round(weather.temp)}°C
                </span>
              </div>
            </div>

            <div className="metrics-grid">
              <div className="metric-item">
                <span className="metric-label">Temperature</span>
                <strong className="metric-value">
                  {weather.temp}°C (Feels {Math.round(weather.feelsLike)}°C)
                </strong>
              </div>

              <div className="metric-item">
                <span className="metric-label">Humidity</span>
                <strong className="metric-value">{weather.humidity}%</strong>
              </div>

              <div className="metric-item">
                <span className="metric-label">Wind Speed</span>
                <strong className="metric-value">
                  {weather.windSpeed} km/h
                </strong>
              </div>

              <div className="metric-item">
                <span className="metric-label">Sunrise</span>
                <strong className="metric-value">{weather.sunrise}</strong>
              </div>

              <div className="metric-item">
                <span className="metric-label">Sunset</span>
                <strong className="metric-value">{weather.sunset}</strong>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;