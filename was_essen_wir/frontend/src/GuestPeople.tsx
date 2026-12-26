import React, { useState } from 'react';
import { GuestData, GuestPerson, PortionOverride, wholeUnit } from './guestAmounts';
import { Icon } from './Icon';

type Props = {
  data: GuestData;
  dirty: boolean;
  stale: boolean;
  busy: boolean;
  editingMeal: boolean;
  error: string;
  newId: () => string;
  onChange: (next: GuestData | null) => void;
  onSave: (next: GuestData) => Promise<void>;
};

// Capture on the grip only, so the rest of a card still scrolls normally.
function dragRow(
  event: React.PointerEvent<HTMLButtonElement>,
  from: number,
  move: (from: number, to: number) => void,
) {
  if (!event.isPrimary || event.button !== 0) return;
  const grip = event.currentTarget;
  const rows = Array.from(grip.closest('table')!.tBodies[0].rows);
  const source = rows[from];
  const pointer = event.pointerId;
  grip.setPointerCapture(pointer);
  let y = event.clientY,
    target = from,
    frame = 0,
    started = false;
  source.classList.add('lifting');
  function locate() {
    let next = from;
    for (const [index, row] of rows.entries()) {
      const rect = row.getBoundingClientRect();
      if (index < from && y < rect.bottom) {
        next = index;
        break;
      }
      if (index > from && y > rect.top) next = index;
    }
    if (target === next) return;
    rows[target].classList.remove('insert-before', 'insert-after');
    target = next;
    if (target !== from) rows[target].classList.add(target < from ? 'insert-before' : 'insert-after');
  }
  function scroll() {
    if (!grip.isConnected) {
      finish();
      return;
    }
    const speed = !started ? 0 : y < 105 ? -12 : y > window.innerHeight - 110 ? 12 : 0;
    if (speed) {
      window.scrollBy(0, speed);
      locate();
    }
    frame = requestAnimationFrame(scroll);
  }
  function track(e: PointerEvent) {
    if (e.pointerId === pointer) {
      started = true;
      y = e.clientY;
      locate();
    }
  }
  function finish(e?: PointerEvent) {
    if (e && e.pointerId !== pointer) return;
    cancelAnimationFrame(frame);
    grip.removeEventListener('pointermove', track);
    grip.removeEventListener('pointerup', finish);
    grip.removeEventListener('lostpointercapture', finish);
    rows[target].classList.remove('insert-before', 'insert-after');
    source.classList.remove('lifting');
    if (e?.type === 'pointerup') move(from, target);
  }
  grip.addEventListener('pointermove', track);
  grip.addEventListener('pointerup', finish);
  grip.addEventListener('lostpointercapture', finish);
  frame = requestAnimationFrame(scroll);
}

export function GuestPeople({
  data,
  dirty,
  stale,
  busy,
  editingMeal,
  error,
  newId,
  onChange,
  onSave,
}: Props) {
  const [mealId, setMealId] = useState('');
  const { people, meals } = data;
  const invalid = people
    .flatMap((p) => p.overrides ?? [])
    .find((o) => !Number.isFinite(o.amount) || o.amount < 0 || o.amount > 1000000);
  const meal = meals.find((m) => m.id === mealId) ?? meals[0];
  function change(next: GuestPerson[]) {
    onChange({
      ...data,
      people: next,
      selected: data.selected.filter((id) => next.some((p) => p.id === id)),
    });
  }
  function move(from: number, to: number) {
    if (from === to || !people[to]) return;
    const next = people.slice();
    next.splice(to, 0, ...next.splice(from, 1));
    change(next);
  }
  function sort(direction: number) {
    const next = people
      .slice()
      .sort((a, b) => direction * a.name.localeCompare(b.name, 'de', { numeric: true, sensitivity: 'base' }));
    if (next.some((p, i) => p !== people[i])) change(next);
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!dirty || busy || stale || editingMeal) return;
    if (invalid) {
      setMealId(invalid.meal_id);
      return;
    }
    await onSave({ ...data, people: people.map((p) => ({ ...p, name: p.name.trim() })) });
  }
  return (
    <details className="card guest-management">
      <summary>Personen verwalten{dirty && <small> · Ungespeichert</small>}</summary>
      {editingMeal && <p>Speichert zuerst das Gericht oder brecht die Bearbeitung ab.</p>}
      <form onSubmit={submit}>
        <fieldset disabled={busy || editingMeal}>
          <div className="people-tools">
            {meal && (
              <label>
                Gericht
                <select value={meal.id} onChange={(e) => setMealId(e.target.value)}>
                  {meals.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {people.length > 1 && (
              <div>
                <button type="button" onClick={() => sort(1)}>
                  A–Z
                </button>
                <button type="button" onClick={() => sort(-1)}>
                  Z–A
                </button>
              </div>
            )}
            <button
              type="button"
              disabled={people.length >= 300}
              onClick={() => change([...people, { id: newId(), name: '', factor: 1 }])}
            >
              Person hinzufügen
            </button>
          </div>
          {people.length > 0 && (
            <>
              <p>Der Portionsfaktor gilt für alle Gerichte. 1 entspricht einer Portion, 0,5 einer halben.</p>
              {meal ? (
                <div className="people-key">
                  <span>Berechnet</span>
                  <span>Feste Menge</span>↺ Zurück zum Faktor
                </div>
              ) : (
                <p>Legt ein Gericht an, um individuelle Mengen einzutragen.</p>
              )}
              <div className="people-scroll" key={meal?.id}>
                <table aria-label="Personen und individuelle Mengen">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Portionsfaktor</th>
                      {meal?.ingredients.map((i) => (
                        <th key={i.id}>
                          {i.name} <small>({i.unit})</small>
                        </th>
                      ))}
                      <th aria-label="Entfernen" />
                    </tr>
                  </thead>
                  <tbody>
                    {people.map((p, index) => {
                      const name = p.name || 'Neue Person';
                      function update(patch: Partial<GuestPerson>) {
                        change(people.map((item) => (item === p ? { ...p, ...patch } : item)));
                      }
                      return (
                        <tr key={p.id}>
                          <td>
                            <div className="people-name">
                              <button
                                className="people-grip"
                                type="button"
                                disabled={people.length < 2}
                                title="Ziehen oder mit Pfeiltasten verschieben"
                                aria-label={name + ' verschieben'}
                                aria-keyshortcuts="ArrowUp ArrowDown"
                                onPointerDown={(e) => dragRow(e, index, move)}
                                onKeyDown={(e) => {
                                  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                                    e.preventDefault();
                                    move(index, index + (e.key === 'ArrowUp' ? -1 : 1));
                                  }
                                }}
                              >
                                ⠿
                              </button>
                              <input
                                required
                                pattern=".*\S.*"
                                maxLength={120}
                                placeholder="Name"
                                aria-label={'Name · ' + name}
                                autoFocus={!p.name}
                                value={p.name}
                                onChange={(e) => update({ name: e.target.value })}
                              />
                            </div>
                          </td>
                          <td>
                            <div className="people-field">
                              <span>Portionsfaktor</span>
                              <input
                                aria-label={'Portionsfaktor · ' + name}
                                required
                                type="number"
                                inputMode="decimal"
                                min="0"
                                max="10"
                                step="any"
                                value={Number.isFinite(p.factor) ? p.factor : ''}
                                onChange={(e) => update({ factor: e.target.valueAsNumber })}
                              />
                            </div>
                          </td>
                          {meal?.ingredients.map((i) => {
                            const matches = (item: PortionOverride) =>
                              item.meal_id === meal.id && item.ingredient_id === i.id;
                            const fixed = p.overrides?.find(matches);
                            const value = fixed?.amount ?? Number((i.amount * p.factor).toFixed(6));
                            const label = i.name + ' (' + i.unit + ') · ' + name;
                            const pieces = wholeUnit(i.unit);
                            function setAmount(amount?: number) {
                              const overrides = (p.overrides ?? []).filter((item) => !matches(item));
                              if (amount !== undefined)
                                overrides.push({ meal_id: meal.id, ingredient_id: i.id!, amount });
                              update({ overrides });
                            }
                            return (
                              <td key={i.id}>
                                <div className="people-field">
                                  <span>
                                    {i.name} <small>({i.unit})</small>
                                  </span>
                                  <div className="people-amount" data-fixed={!!fixed}>
                                    {pieces && (
                                      <button
                                        type="button"
                                        aria-label={label + ' verringern'}
                                        disabled={!value || value < 0}
                                        onClick={() => setAmount(Math.max(0, Number((value - 1).toFixed(6))))}
                                      >
                                        −
                                      </button>
                                    )}
                                    <input
                                      type="number"
                                      inputMode="decimal"
                                      step="any"
                                      min="0"
                                      max={fixed ? 1000000 : undefined}
                                      aria-label={label}
                                      title={fixed ? 'Feste Menge' : 'Über den Faktor berechnet'}
                                      value={Number.isFinite(value) ? value : ''}
                                      onFocus={(e) => e.target.select()}
                                      onChange={(e) => setAmount(e.target.valueAsNumber)}
                                      onBlur={(e) => {
                                        if (!e.target.value && !e.target.validity.badInput) setAmount();
                                      }}
                                    />
                                    {pieces && (
                                      <button
                                        type="button"
                                        aria-label={label + ' erhöhen'}
                                        disabled={!Number.isFinite(value) || value >= 1000000}
                                        onClick={() => setAmount(Number((value + 1).toFixed(6)))}
                                      >
                                        +
                                      </button>
                                    )}
                                  </div>
                                  <button
                                    className="people-reset"
                                    type="button"
                                    aria-label={label + ' zurücksetzen'}
                                    title="Zurück zum Faktor"
                                    disabled={!fixed}
                                    onClick={() => setAmount()}
                                  >
                                    ↺
                                  </button>
                                </div>
                              </td>
                            );
                          })}
                          <td>
                            <button
                              type="button"
                              className="guest-icon-button guest-delete-button"
                              aria-label={name + ' löschen'}
                              onClick={() => {
                                if (
                                  !p.name ||
                                  confirm('„' + name + '“ beim Speichern löschen und vom Tisch entfernen?')
                                )
                                  change(people.filter((item) => item !== p));
                              }}
                            >
                              <Icon name="trash" size={19} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
          {dirty && (
            <div className="people-save">
              {invalid && (
                <p role="alert">
                  Bitte die Menge für „{meals.find((m) => m.id === invalid.meal_id)?.name}“ prüfen. Zulässig
                  sind Werte von 0 bis 1.000.000.
                </p>
              )}
              {(stale || error) && (
                <p role="alert">
                  {stale
                    ? 'Die Daten wurden inzwischen geändert. Verwerft den Entwurf, um den aktuellen Stand zu laden.'
                    : error}
                </p>
              )}
              <button type="button" onClick={() => onChange(null)}>
                Verwerfen
              </button>
              <button className="primary" disabled={stale}>
                {busy ? 'Speichert …' : 'Änderungen speichern'}
              </button>
            </div>
          )}
        </fieldset>
      </form>
    </details>
  );
}
