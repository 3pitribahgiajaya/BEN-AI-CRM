/* BEN AI CRM — satuan & konversi terukur
 * Base units: kg untuk massa, L untuk volume.
 * Konversi massa <-> volume hanya jika densitas (kg/L) tersedia.
 */
(function (global) {
  'use strict';
  const MASS = { mg: 1e-6, g: 1e-3, kg: 1, ton: 1000, t: 1000 };
  const VOLUME = { mL: 1e-3, L: 1, m3: 1000 };
  const norm = (u) => String(u || '').trim();
  const finite = (v) => v !== '' && v !== null && v !== undefined && Number.isFinite(Number(v));
  function convert(value, from, to, densityKgL) {
    if (!finite(value)) throw new Error('Nilai harus berupa angka yang valid.');
    const v = Number(value), a = norm(from), b = norm(to);
    if (a === b) return v;
    if (MASS[a] && MASS[b]) return v * MASS[a] / MASS[b];
    if (VOLUME[a] && VOLUME[b]) return v * VOLUME[a] / VOLUME[b];
    if (!finite(densityKgL) || Number(densityKgL) <= 0) {
      throw new Error('Konversi berat-volume memerlukan densitas (kg/L) yang valid.');
    }
    const d = Number(densityKgL);
    if (MASS[a] && VOLUME[b]) return (v * MASS[a] / d) / VOLUME[b];
    if (VOLUME[a] && MASS[b]) return (v * VOLUME[a] * d) / MASS[b];
    throw new Error('Pasangan satuan tidak didukung.');
  }
  function fromPackage(count, capacity, capacityUnit, targetUnit, densityKgL) {
    if (!finite(count) || Number(count) < 0 || !finite(capacity) || Number(capacity) < 0) {
      throw new Error('Jumlah kemasan dan kapasitas harus angka nol atau lebih.');
    }
    return convert(Number(count) * Number(capacity), capacityUnit, targetUnit, densityKgL);
  }
  function result(value, unit, densityKgL) {
    const u = norm(unit);
    const out = { originalValue: Number(value), originalUnit: u, kg: null, L: null };
    if (MASS[u]) out.kg = convert(value, u, 'kg');
    if (VOLUME[u]) out.L = convert(value, u, 'L');
    if (out.kg !== null && finite(densityKgL) && Number(densityKgL) > 0) out.L = convert(out.kg, 'kg', 'L', densityKgL);
    if (out.L !== null && finite(densityKgL) && Number(densityKgL) > 0) out.kg = convert(out.L, 'L', 'kg', densityKgL);
    return out;
  }
  global.BEN_UNITS = Object.freeze({
    massUnits: Object.keys(MASS), volumeUnits: Object.keys(VOLUME),
    convert, fromPackage, normalize: result
  });
})(window);