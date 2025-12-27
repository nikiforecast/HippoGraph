import {UnitType, SpecificUnit} from '../types';

// Unit labels mapping
export const SPECIFIC_UNITS: Record<UnitType, {value: SpecificUnit, label: string}[]> = {
  volume: [
    {value: 'ml', label: 'Millilitres (ml)'},
    {value: 'litres', label: 'Litres (L)'},
    {value: 'cup', label: 'Cups (cup)'},
    {value: 'unit', label: 'Alcohol units (unit)'},
  ],
  duration: [
    {value: 'seconds', label: 'Seconds'},
    {value: 'minutes', label: 'Minutes'},
    {value: 'hours', label: 'Hours'},
  ],
  measurements: [
    {value: 'cm', label: 'Centimetres (cm)'},
    {value: 'metres', label: 'Metres (m)'},
    {value: 'inches', label: 'Inches (in)'},
    {value: 'feet', label: 'Feet (ft)'},
  ],
  distance: [
    {value: 'km', label: 'Kilometres (km)'},
    {value: 'miles', label: 'Miles (mi)'},
  ],
  weight: [
    {value: 'kg', label: 'Kilograms (kg)'},
    {value: 'pounds', label: 'Pounds (lb)'},
  ],
  height: [
    {value: 'metric', label: 'Metric (cm/m)'},
    {value: 'imperial', label: 'Imperial (ft/in)'},
  ],
  speed: [
    {value: 'min_per_km', label: 'Minutes per km'},
    {value: 'min_per_mile', label: 'Minutes per mile'},
  ],
};

export const getShortUnitLabel = (unitType: UnitType, specificUnit: SpecificUnit): string => {
  const units = SPECIFIC_UNITS[unitType];
  const unit = units?.find(u => u.value === specificUnit);
  if (!unit) return specificUnit;
  // Extract short form from label like "Centimetres (cm)" -> "cm"
  const match = unit.label.match(/\(([^)]+)\)/);
  return match ? match[1] : unit.label;
};


