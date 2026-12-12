import {useState} from 'react';
import {planState} from './planState';

type Plan = {day: string; dish_id: number|null; original_dish_id?: number|null; status: string};
type CookingEvent = {id: number; day: string; dish_id: number; version: number};
type Props = {
  celebratingDay?: string;
  today: string;
  plans: Plan[];
  history: CookingEvent[];
  dishes: {id: number; name: string}[];
  busy: boolean;
  onCook: (day: string, dishId: number) => void;
  onChoose: (day: string, event?: CookingEvent) => void;
  onDelete: (event: CookingEvent) => void;
  onAdd: () => void;
};

function previousDay(day: string, offset: number) {
  const date = new Date(day + 'T12:00:00Z');
  date.setUTCDate(date.getUTCDate() - offset);
  return date.toISOString().slice(0, 10);
}

const statusLabels: Record<string, string> = {
  suggested: 'Vorschlag · noch nicht als gekocht erfasst',
  confirmed: 'Eingeplant · noch nicht als gekocht erfasst',
  fixed: 'Eingeplant · noch nicht als gekocht erfasst',
};

export function CookingHistory({celebratingDay, today, plans, history, dishes, busy, onCook, onChoose, onDelete, onAdd}: Props) {
  const [visibleDays, setVisibleDays] = useState(7);
  const plansByDay = new Map(plans.map(plan => [plan.day, plan]));
  const historyByDay = new Map(history.map(event => [event.day, event]));
  const dishesById = new Map(dishes.map(dish => [dish.id, dish]));

  const renderedDays = Array.from({length: visibleDays}, (_, index) => previousDay(today, index)).map(day => {
      const plan = plansByDay.get(day), event = historyByDay.get(day);
      const plannedId = plan?.dish_id ?? plan?.original_dish_id;
      const proposed = plannedId ? dishesById.get(plannedId) : undefined;
      const nothingCooked = !event && plan?.status === 'empty';
      const actual = event ? dishesById.get(event.dish_id) : undefined;
      const dayDate = new Date(day + 'T12:00:00');
      const date = dayDate.toLocaleDateString('de-DE', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'});
      const weekday = dayDate.toLocaleDateString('de-DE', {weekday: 'long'});
      const calendarDate = dayDate.toLocaleDateString('de-DE', {day: 'numeric', month: 'long'});
      return <div className={'history-row'+(celebratingDay===day?' cooking-success':'')} data-state={planState(day, today, plan?.status, !!event)} key={day}>
        <time className="history-date" dateTime={day} aria-label={date} title={date}>
          <span className="history-weekday">{weekday}</span>
          <span>{calendarDate}</span>
        </time>
        <div className="history-day">
          <strong>{event ? actual?.name || 'Unbekanntes Gericht' : nothingCooked ? 'Nichts gekocht' : proposed?.name || 'Kein Vorschlag gespeichert'}</strong>
          <div className="history-meta"><span className={'history-status status ' + (event ? 'cooked' : plan?.status || '')}>
            {event ? '✓ Gekocht' : nothingCooked ? 'Als nicht gekocht erfasst' : proposed ? statusLabels[plan?.status || ''] || 'Noch nicht als gekocht erfasst' : 'Noch nicht als gekocht erfasst'}
          </span>
          {proposed && ((event && proposed.id !== event.dish_id) || nothingCooked) && <span className="history-planned">Eigentlich war geplant: {proposed.name}</span>}</div>
        </div>
        <div className="history-actions">
          {event ? <>
            <button disabled={busy} aria-label={`Kochereignis vom ${date} bearbeiten`} onClick={() => onChoose(day, event)}>Ändern</button>
            <button className="day-symbol" title="Kochereignis löschen" disabled={busy} aria-label={`Kochereignis vom ${date} löschen`} onClick={() => onDelete(event)}><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/></svg></button>
          </> : <>
            {proposed && !nothingCooked && <button className="day-symbol" title="Als gekocht speichern" aria-label={`${date}: Als gekocht speichern`} disabled={busy} onClick={() => onCook(day, proposed.id)}><span aria-hidden="true">✓</span></button>}
            <button disabled={busy} onClick={() => onChoose(day)}>Ändern</button>
          </>}
        </div>
      </div>;
    });

  return <section className="card cooking-history">
    <div className="section-title"><h3>Eure vergangenen Tage</h3><button disabled={busy} onClick={onAdd}>＋ Nachtragen</button></div>
    {renderedDays.slice(0, 7)}
    <details className="history-older" onToggle={event => {const open = event.currentTarget.open; setVisibleDays(count => open ? Math.max(count, 37) : 7);}}>
      <summary>Ältere Tage anzeigen</summary>
      {renderedDays.slice(7)}
      <button className="history-more" onClick={() => setVisibleDays(count => count + 30)}>30 weitere Tage anzeigen</button>
    </details>
  </section>;
}
