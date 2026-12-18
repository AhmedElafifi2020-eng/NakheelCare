import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { AL_DHAFRA_DEFAULT_LAT, AL_DHAFRA_DEFAULT_LON } from './FarmLocationMap';
import { useLanguage } from '../i18n/LanguageContext';
import {
  formatLocalizedDate,
  translateCropType,
  translateIssueName,
  translateSeverityLabel,
  type Language,
} from '../i18n/translations';
import type { Farm, PalmReport, PalmSeverity } from '../types';

interface DashboardMapProps {
  farm: Farm | null;
  reports: PalmReport[];
}

const SEVERITY_COLORS: Record<PalmSeverity, string> = {
  low: '#16A34A',
  medium: '#EA580C',
  high: '#DC2626',
};

function createFarmIcon() {
  return L.divIcon({
    className: 'nakheel-farm-marker',
    html: `<div style="width:30px;height:30px;border-radius:10px;background:#1F6B43;border:3px solid #FBF9F4;box-shadow:0 4px 10px rgba(0,0,0,0.28);display:flex;align-items:center;justify-content:center;">
      <div style="width:8px;height:8px;border-radius:9999px;background:#E9C46A;"></div>
    </div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

function createReportIcon(severity: PalmSeverity) {
  const color = SEVERITY_COLORS[severity] ?? SEVERITY_COLORS.low;
  return L.divIcon({
    className: 'nakheel-report-marker',
    html: `<div style="width:22px;height:22px;border-radius:9999px;background:${color};border:2.5px solid #FBF9F4;box-shadow:0 3px 8px rgba(0,0,0,0.28);"></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

function buildReportPopupElement(
  report: PalmReport,
  language: Language,
  demoLabel: string,
): HTMLElement {
  const wrapper = document.createElement('div');
  wrapper.style.minWidth = '170px';
  wrapper.style.maxWidth = '220px';
  wrapper.dir = language === 'ar' ? 'rtl' : 'ltr';
  wrapper.style.fontFamily =
    language === 'ar'
      ? '"Cairo", "DM Sans", system-ui, sans-serif'
      : '"DM Sans", system-ui, sans-serif';

  if (report.thumbnail) {
    const img = document.createElement('img');
    img.src = report.thumbnail;
    img.alt = translateIssueName(report.aiIssue, language, report.issueAr);
    img.style.width = '100%';
    img.style.height = '100px';
    img.style.objectFit = 'cover';
    img.style.borderRadius = '8px';
    img.style.marginBottom = '8px';
    wrapper.appendChild(img);
  }

  const title = document.createElement('p');
  title.textContent = translateIssueName(report.aiIssue, language, report.issueAr);
  title.style.margin = '0 0 4px 0';
  title.style.fontWeight = '700';
  title.style.fontSize = '13px';
  title.style.color = '#152419';
  wrapper.appendChild(title);

  const meta = document.createElement('p');
  const dateText = formatLocalizedDate(report.createdAt, language);
  const sevText = translateSeverityLabel(report.aiSeverity, language, 'short');
  meta.textContent = `${dateText} · ${sevText}${report.isDemo ? ` · ${demoLabel}` : ''}`;
  meta.style.margin = '0';
  meta.style.fontSize = '11px';
  meta.style.color = '#5A675C';
  wrapper.appendChild(meta);

  return wrapper;
}

export function DashboardMap({ farm, reports }: DashboardMapProps) {
  const { language, t } = useLanguage();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialLat = farm?.latitude ?? AL_DHAFRA_DEFAULT_LAT;
    const initialLon = farm?.longitude ?? AL_DHAFRA_DEFAULT_LON;

    const map = L.map(containerRef.current, {
      center: [initialLat, initialLon],
      zoom: 12,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    layerGroupRef.current = layerGroup;

    let isMounted = true;
    const resizeTimer = window.setTimeout(() => {
      if (!isMounted || mapRef.current !== map) return;
      map.invalidateSize({ animate: false });
    }, 150);

    return () => {
      isMounted = false;
      window.clearTimeout(resizeTimer);
      map.stop();
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();
    const boundsPoints: L.LatLngExpression[] = [];

    if (farm) {
      const farmPopup = document.createElement('div');
      farmPopup.dir = language === 'ar' ? 'rtl' : 'ltr';
      const farmTitle = document.createElement('p');
      farmTitle.textContent = farm.name;
      farmTitle.style.margin = '0 0 2px 0';
      farmTitle.style.fontWeight = '700';
      farmTitle.style.fontSize = '13px';
      farmTitle.style.color = '#175233';
      const farmMeta = document.createElement('p');
      farmMeta.textContent = `${translateCropType(farm.cropType, language)} · ${t.common.treesCount(farm.treeCount)}`;
      farmMeta.style.margin = '0';
      farmMeta.style.fontSize = '11px';
      farmMeta.style.color = '#5A675C';
      farmPopup.appendChild(farmTitle);
      farmPopup.appendChild(farmMeta);

      L.marker([farm.latitude, farm.longitude], { icon: createFarmIcon() })
        .bindPopup(farmPopup)
        .addTo(layerGroup);
      boundsPoints.push([farm.latitude, farm.longitude]);
    }

    for (const report of reports) {
      if (!Number.isFinite(report.latitude) || !Number.isFinite(report.longitude)) {
        continue;
      }
      L.marker([report.latitude, report.longitude], {
        icon: createReportIcon(report.aiSeverity),
      })
        .bindPopup(buildReportPopupElement(report, language, t.common.demoTag))
        .addTo(layerGroup);
      boundsPoints.push([report.latitude, report.longitude]);
    }

    if (boundsPoints.length > 1) {
      map.fitBounds(L.latLngBounds(boundsPoints), { padding: [36, 36], maxZoom: 15 });
    } else if (boundsPoints.length === 1) {
      map.setView(boundsPoints[0], 13, { animate: false });
    }
  }, [farm, reports, language, t]);

  return (
    <div
      ref={containerRef}
      data-testid="dashboard-reports-map"
      className="w-full h-72 sm:h-80 rounded-2xl overflow-hidden border border-[#DFD5C0] bg-[#EAE1CE]"
    />
  );
}
