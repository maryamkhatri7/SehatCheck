// Builds an honest, general-education "why is this happening right now"
// block for an illness. Two independent signals feed it:
//  1. Live weather for a city (if the illness is weather-sensitive and a
//     city was supplied) — fetched from Open-Meteo, a free public API
//     that needs no API key.
//  2. A static, general "modern lifestyle factors" note for conditions
//     that are more of a lifestyle/behavioural pattern than a weather one
//     (e.g. PCOS/PCOD, iron-deficiency anaemia) — this is general
//     educational content, never a claim about any specific patient.
//
// This deliberately never invents real-world epidemiological numbers —
// it only ever describes *plausible general contributing factors*, and
// always says so explicitly in the disclaimer that ships alongside it.

const geocodeCache = new Map();
const weatherCache = new Map();
const CACHE_MS = 30 * 60 * 1000; // 30 minutes — weather doesn't need to be fetched every request

async function geocodeCity(city) {
  const key = city.toLowerCase().trim();
  const cached = geocodeCache.get(key);
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.value;

  try {
    const res = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`
    );
    const json = await res.json();
    const hit = json?.results?.[0];
    const value = hit ? { lat: hit.latitude, lon: hit.longitude, resolvedName: hit.name, country: hit.country } : null;
    geocodeCache.set(key, { value, at: Date.now() });
    return value;
  } catch {
    return null;
  }
}

async function getCurrentWeather(city) {
  const location = await geocodeCity(city);
  if (!location) return null;

  const key = `${location.lat},${location.lon}`;
  const cached = weatherCache.get(key);
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.value;

  try {
    const res = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${location.lat}&longitude=${location.lon}&current=temperature_2m,relative_humidity_2m,weather_code&timezone=auto`
    );
    const json = await res.json();
    const current = json?.current;
    if (!current) return null;

    const value = {
      city: location.resolvedName,
      country: location.country,
      tempC: current.temperature_2m,
      humidity: current.relative_humidity_2m,
      weatherCode: current.weather_code,
    };
    weatherCache.set(key, { value, at: Date.now() });
    return value;
  } catch {
    return null;
  }
}

// WMO weather codes, simplified
function describeWeatherCode(code) {
  if (code === 0) return "clear skies";
  if ([1, 2, 3].includes(code)) return "partly cloudy conditions";
  if ([45, 48].includes(code)) return "fog/haze";
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return "rain";
  if ([95, 96, 99].includes(code)) return "thunderstorms";
  if ([71, 73, 75, 85, 86].includes(code)) return "snow";
  return "mixed conditions";
}

function weatherReasonFor({ tempC, humidity, weatherCode }) {
  const cond = describeWeatherCode(weatherCode);
  const reasons = [];
  if (tempC != null) {
    if (tempC >= 33) {
      reasons.push(
        "Very high temperatures increase risk of heat exhaustion/heatstroke and encourage dehydration, and sudden AC-to-heat transitions are a common trigger for throat and viral infections."
      );
    } else if (tempC <= 15) {
      reasons.push(
        "Cooler temperatures are linked with a rise in seasonal flu and common-cold cases, since viruses that cause respiratory infections survive longer and spread more easily in cooler, drier air."
      );
    } else if (tempC >= 25 && humidity != null && humidity >= 65) {
      reasons.push(
        "Warm, humid weather is favourable for mosquito breeding, which is why dengue/malaria-type viral fevers tend to rise in this kind of weather."
      );
    }
  }
  if (humidity != null && humidity >= 70) {
    reasons.push("High humidity right now can also worsen allergy and asthma-type symptoms for some people.");
  }
  return { cond, reasons };
}

/**
 * @param {{illness: {name:string, weatherSensitive?:boolean, lifestyleFactors?:string[], category?:string}, city?:string}} params
 */
export async function buildWhyTrending({ illness, city }) {
  const block = { weather: null, lifestyle: null, note: null };

  if (illness.lifestyleFactors?.length) {
    block.lifestyle = {
      summary: `${illness.name} is increasingly common in modern day-to-day life. General contributing factors doctors and researchers commonly point to include:`,
      factors: illness.lifestyleFactors,
      disclaimer:
        "These are general population-level factors, not a diagnosis or explanation for any specific patient's case.",
    };
  }

  if (illness.weatherSensitive) {
    if (!city) {
      block.note = "Add a city above to see live weather context for why this may be more common right now.";
    } else {
      const weather = await getCurrentWeather(city);
      if (weather) {
        const { cond, reasons } = weatherReasonFor(weather);
        block.weather = {
          city: weather.city,
          tempC: weather.tempC,
          humidity: weather.humidity,
          condition: cond,
          reasons: reasons.length
            ? reasons
            : ["No strong weather-linked pattern for these conditions right now — current weather looks fairly neutral for this illness."],
          disclaimer:
            "This links known general weather-illness patterns to today's live weather in the chosen city. It is not a forecast or confirmation of an outbreak.",
        };
      } else {
        block.note = `Couldn't find weather data for "${city}" — check the spelling and try again.`;
      }
    }
  }

  return block.weather || block.lifestyle || block.note ? block : null;
}
