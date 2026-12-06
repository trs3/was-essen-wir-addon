"""Optional household guest calculator, stored with the household settings."""
import json
from typing import Annotated

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field, model_validator

from . import db

router = APIRouter()
Name = Annotated[str, Field(min_length=1, max_length=120, pattern=r'\S')]
Identifier = Annotated[str, Field(min_length=1, max_length=80)]


class PortionOverride(BaseModel):
    meal_id: Identifier
    ingredient_id: Identifier
    amount: float = Field(ge=0, le=1000000, allow_inf_nan=False)


class Person(BaseModel):
    id: Identifier
    name: Name
    factor: float = Field(default=1, ge=0, le=10, allow_inf_nan=False)
    overrides: list[PortionOverride] = Field(default_factory=list, max_length=1000)


class Ingredient(BaseModel):
    id: Identifier | None = None
    name: Name
    amount: float = Field(gt=0, le=1000000, allow_inf_nan=False)
    unit: Annotated[str, Field(min_length=1, max_length=30, pattern=r'\S')]
    whole: bool = False


class Meal(BaseModel):
    id: Identifier
    name: Name
    ingredients: list[Ingredient] = Field(min_length=1, max_length=100)


class GuestData(BaseModel):
    people: list[Person] = Field(default_factory=list, max_length=300)
    meals: list[Meal] = Field(default_factory=list, max_length=300)
    selected: list[Identifier] = Field(default_factory=list, max_length=300)

    @model_validator(mode='after')
    def valid_ids(self):
        ids = [p.id for p in self.people]
        meals = [m.id for m in self.meals]
        if len(set(ids)) != len(ids) or len(set(meals)) != len(meals):
            raise ValueError('Personen und Gerichte benötigen eindeutige IDs')
        ingredients = set()
        for meal in self.meals:
            # Older datasets have no ingredient IDs. Assign stable IDs before the
            # first edit; subsequent saves keep them through renaming/reordering.
            used = {ingredient.id for ingredient in meal.ingredients if ingredient.id is not None}
            seen = set()
            for index, ingredient in enumerate(meal.ingredients):
                if ingredient.id is None:
                    candidate = f'legacy-{index}'
                    suffix = 0
                    while candidate in used:
                        suffix += 1
                        candidate = f'legacy-{index}-{suffix}'
                    ingredient.id = candidate
                    used.add(candidate)
                if ingredient.id in seen:
                    raise ValueError('Zutaten benötigen eindeutige IDs innerhalb eines Gerichts')
                seen.add(ingredient.id)
                ingredients.add((meal.id, ingredient.id))
        for person in self.people:
            seen = set()
            for override in person.overrides:
                key = (override.meal_id, override.ingredient_id)
                if key not in ingredients or key in seen:
                    raise ValueError('Individuelle Mengen benötigen eindeutige, vorhandene Zutaten')
                seen.add(key)
        if len(set(self.selected)) != len(self.selected) or not set(self.selected) <= set(ids):
            raise ValueError('Ungültige Gästeauswahl')
        return self


class GuestUpdate(GuestData):
    revision: int = Field(ge=0)


def value(c, key, default):
    row = c.execute('SELECT value FROM settings WHERE key=?', (key,)).fetchone()
    return row['value'] if row else default


def enabled(c):
    return value(c, 'guests_enabled', 'false') == 'true'


def read(c):
    return GuestData.model_validate_json(value(c, 'guest_data', '{}')).model_dump()


def revision(c):
    return int(value(c, 'guests_version', '0'))


def write(c, data):
    for key, content in [('guest_data', json.dumps(data)), ('guests_version', str(revision(c) + 1))]:
        c.execute('INSERT INTO settings VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', (key, content))


def require_enabled(c):
    if not enabled(c):
        raise HTTPException(403, 'Bitte das Modul Gäste & Mengen in den Einstellungen aktivieren.')


@router.get('/api/guests')
def get_guests():
    with db.transaction() as c:
        require_enabled(c)
        return {**read(c), 'revision': revision(c)}


@router.put('/api/guests')
def update_guests(body: GuestUpdate):
    with db.transaction(True) as c:
        require_enabled(c)
        if body.revision != revision(c):
            raise HTTPException(409, 'Gäste & Mengen inzwischen geändert. Der aktuelle Stand wurde geladen. Bitte die Änderung erneut öffnen.')
        data = GuestData.model_validate(body.model_dump()).model_dump()
        write(c, data)
        return {**data, 'revision': revision(c)}
