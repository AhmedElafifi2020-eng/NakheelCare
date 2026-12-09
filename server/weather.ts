import type { Request, Response } from 'express';

// Default coordinates: Madinat Zayed, Al Dhafra, UAE
export const DEFAULT_AL_DHAFRA_LAT = 23.6525;
export const DEFAULT_AL_DHAFRA_LON = 53.7056;

export interface WeatherForecastDay {
  date: string;
  et0Mm: number;
  tempMaxC: number;
  windSpeedMaxKmh: number;
  precipitationMm: number;
}

export interface WeatherResponsePayload {
  location: {
    latitude: number;
    longitude: number;
    timezone: string;
  };
  current: {
    temperatureC: number;
    humidityPercent: number;
    windSpeedKmh: number;
    weatherCode: number;
    et0Mm: number;
  };
  forecast: WeatherForecastDay[];
}

interface OpenMeteoRawResponse {
  latitude?: number;
  longitude?: number;
  timezone?: string;
  current?: {
    temperature_2m?: number;
    relative_humidity_2m?: number;
    wind_speed_10m?: number;
    weather_code?: number;
  };
  daily?: {
    time?: string[];
    et0_fao_evapotranspiration?: number[];
    temperature_2m_max?: number[];
    wind_speed_10m_max?: number[];
    precipitation_sum?: number[];
  };
}

export async function handleWeatherRequest(req: Request, res: Response): Promise<void> {
  const latParam = req.query.lat;
  const lonParam = req.query.lon;

  const latitude =
    typeof latParam === 'string' && latParam.trim() !== ''
      ? Number(latParam)
      : DEFAULT_AL_DHAFRA_LAT;
  const longitude =
    typeof lonParam === 'string' && lonParam.trim() !== ''
      ? Number(lonParam)
      : DEFAULT_AL_DHAFRA_LON;

  if (
    !Number.isFinite(latitude) ||
    latitude < -90 ||
    latitude > 90 ||
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180
  ) {
    res.status(400).json({
      error: 'Please provide valid latitude (-90 to 90) and longitude (-180 to 180).',
    });
    return;
  }

  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', latitude.toFixed(4));
  url.searchParams.set('longitude', longitude.toFixed(4));
  url.searchParams.set(
    'current',
    'temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code',
  );
  url.searchParams.set(
    'daily',
    'et0_fao_evapotranspiration,temperature_2m_max,wind_speed_10m_max,precipitation_sum',
  );
  url.searchParams.set('forecast_days', '3');
  url.searchParams.set('timezone', 'auto');

  try {
    const upstream = await fetch(url.toString(), {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(10_000),
    });

    if (!upstream.ok) {
      res.status(502).json({
        error: 'Unable to fetch live weather data from Open-Meteo right now. Please try again.',
      });
      return;
    }

    const raw = (await upstream.json()) as OpenMeteoRawResponse;
    const times = raw.daily?.time ?? [];
    const et0List = raw.daily?.et0_fao_evapotranspiration ?? [];
    const tempMaxList = raw.daily?.temperature_2m_max ?? [];
    const windMaxList = raw.daily?.wind_speed_10m_max ?? [];
    const precipList = raw.daily?.precipitation_sum ?? [];

    if (
      !raw.current ||
      times.length === 0 ||
      et0List.length === 0 ||
      typeof et0List[0] !== 'number'
    ) {
      res.status(502).json({
        error: 'Weather service returned incomplete evapotranspiration data.',
      });
      return;
    }

    const forecast: WeatherForecastDay[] = times.slice(0, 3).map((date, idx) => ({
      date,
      et0Mm: Number((et0List[idx] ?? et0List[0] ?? 0).toFixed(2)),
      tempMaxC: Number((tempMaxList[idx] ?? raw.current?.temperature_2m ?? 0).toFixed(1)),
      windSpeedMaxKmh: Number((windMaxList[idx] ?? raw.current?.wind_speed_10m ?? 0).toFixed(1)),
      precipitationMm: Number((precipList[idx] ?? 0).toFixed(1)),
    }));

    const payload: WeatherResponsePayload = {
      location: {
        latitude: raw.latitude ?? latitude,
        longitude: raw.longitude ?? longitude,
        timezone: raw.timezone ?? 'Asia/Dubai',
      },
      current: {
        temperatureC: Number((raw.current.temperature_2m ?? 0).toFixed(1)),
        humidityPercent: Math.round(raw.current.relative_humidity_2m ?? 0),
        windSpeedKmh: Number((raw.current.wind_speed_10m ?? 0).toFixed(1)),
        weatherCode: raw.current.weather_code ?? 0,
        et0Mm: forecast[0].et0Mm,
      },
      forecast,
    };

    res.json(payload);
  } catch (err) {
    console.error('Open-Meteo fetch failed:', err);
    res.status(502).json({
      error: 'Could not connect to the weather service. Please check your connection and retry.',
    });
  }
}
