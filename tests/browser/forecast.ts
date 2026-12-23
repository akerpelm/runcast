/** A mild, dry week in New York around the tests' date, shaped like Open-Meteo's answers. */
const DAYS = ["09", "10", "11", "12", "13", "14", "15", "16"].map((d) => `2026-12-${d}`);
const HOURS = DAYS.flatMap((day) => Array.from({ length: 24 }, (_, h) => `${day}T${String(h).padStart(2, "0")}:00`));
const UTC_OFFSET_SECONDS = -5 * 3600;

const everyHour = (value: number) => HOURS.map(() => value);
const everyDay = <T>(value: T) => DAYS.map(() => value);

export const WEATHER = {
  utc_offset_seconds: UTC_OFFSET_SECONDS,
  current: { temperature_2m: 45, relative_humidity_2m: 50, wind_speed_10m: 4, precipitation: 0, cloud_cover: 20 },
  hourly: {
    time: HOURS,
    temperature_2m: everyHour(45),
    relative_humidity_2m: everyHour(50),
    dew_point_2m: everyHour(28),
    apparent_temperature: everyHour(43),
    precipitation_probability: everyHour(0),
    precipitation: everyHour(0),
    rain: everyHour(0),
    snowfall: everyHour(0),
    cloud_cover: everyHour(20),
    wind_speed_10m: everyHour(4),
    wind_gusts_10m: everyHour(7),
    wind_direction_10m: everyHour(200),
    uv_index: everyHour(1),
    visibility: everyHour(50000),
    weather_code: everyHour(1),
  },
  daily: {
    time: DAYS,
    sunrise: DAYS.map((d) => `${d}T07:08`),
    sunset: DAYS.map((d) => `${d}T16:29`),
    temperature_2m_max: everyDay(45),
    temperature_2m_min: everyDay(45),
    precipitation_sum: everyDay(0),
    wind_speed_10m_max: everyDay(4),
  },
};

export const AIR_QUALITY = {
  utc_offset_seconds: UTC_OFFSET_SECONDS,
  hourly: { time: HOURS, us_aqi: everyHour(30), pm10: everyHour(8), pm2_5: everyHour(5) },
};
