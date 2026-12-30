import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { LAND_PATH, MAP_HEIGHT, MAP_WIDTH, project } from '@/lib/worldMap';
import { colors } from '@/lib/theme';
import { useTranslation } from '@/i18n';
import type { LocationStats } from '@/types';
import { themed } from '@saicommons/drawer';

interface LocationMapProps {
  locations: LocationStats[];
  selected: number | null;
  onSelect: (index: number) => void;
  zoom: number;
  onZoom: (zoom: number) => void;
}

export const MAX_ZOOM = 8;
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** A world map with one marker per place, sized by its chant count. */
export function LocationMap({ locations, selected, onSelect, zoom, onZoom }: LocationMapProps) {
  const { t } = useTranslation();
  const width = MAP_WIDTH / zoom;
  const height = MAP_HEIGHT / zoom;
  // Zooming centres on the chosen place, or the busiest one.
  const focus = locations[selected ?? 0];
  const centre = focus ? project(focus.longitude, focus.latitude) : { x: MAP_WIDTH / 2, y: MAP_HEIGHT / 2 };
  const left = clamp(centre.x - width / 2, 0, MAP_WIDTH - width);
  const top = clamp(centre.y - height / 2, 0, MAP_HEIGHT - height);
  const most = locations.reduce((max, place) => Math.max(max, place.chants), 0) || 1;
  // Marker radius in map units; dividing by the zoom keeps it the same size on screen.
  const radius = (chants: number) => (2 + 4 * Math.sqrt(chants / most)) / zoom;

  return (
    <View>
      <View style={styles.map}>
        <Svg width="100%" height="100%" viewBox={`${left} ${top} ${width} ${height}`}>
          <Rect x={0} y={0} width={MAP_WIDTH} height={MAP_HEIGHT} fill={colors.paper} />
          <Path d={LAND_PATH} fill={colors.primaryTint} />
          {locations.map((place, index) => {
            const { x, y } = project(place.longitude, place.latitude);
            return (
              <Circle
                key={`${place.country}-${place.city}`}
                cx={x}
                cy={y}
                r={radius(place.chants)}
                fill={index === selected ? colors.ink : colors.primary}
                fillOpacity={index === selected ? 0.95 : 0.65}
                stroke={colors.white}
                strokeWidth={0.5 / zoom}
              />
            );
          })}
        </Svg>
        {/* Touch targets over the markers, which behave the same on web, iOS and Android. */}
        {locations.map((place, index) => {
          const { x, y } = project(place.longitude, place.latitude);
          if (x < left || x > left + width || y < top || y > top + height) return null;
          return (
            <Pressable
              key={`${place.country}-${place.city}`}
              onPress={() => onSelect(index)}
              accessibilityRole="button"
              accessibilityLabel={`${place.city}, ${place.country}: ${t('adminMap.users')} ${place.users}, ${place.chants} ${t('map.chants')}`}
              style={[styles.target, { left: `${((x - left) / width) * 100}%`, top: `${((y - top) / height) * 100}%` }]}
            />
          );
        }).reverse()}
      </View>
      <View style={styles.zoomRow}>
        {([['−', zoom / 2, 'adminMap.zoomOut'], ['+', zoom * 2, 'adminMap.zoomIn']] as const).map(([sign, next, label]) => {
          const disabled = next < 1 || next > MAX_ZOOM;
          return (
            <Pressable
              key={sign}
              onPress={() => onZoom(next)}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityLabel={t(label)}
              style={[styles.zoomButton, disabled && styles.zoomDisabled]}
            >
              <Text style={styles.zoomText}>{sign}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const TARGET = 22;
const styles = themed(StyleSheet.create({
  map: { width: '100%', aspectRatio: MAP_WIDTH / MAP_HEIGHT, overflow: 'hidden', borderRadius: 10 },
  target: { position: 'absolute', width: TARGET, height: TARGET, marginLeft: -TARGET / 2, marginTop: -TARGET / 2 },
  zoomRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 8 },
  zoomButton: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  zoomDisabled: { opacity: 0.35 },
  zoomText: { fontSize: 20, color: colors.primary },
}));
