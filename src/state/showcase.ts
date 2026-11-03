import { useSyncExternalStore } from "react";
import {
  CHARACTERS,
  DEFAULT_CHARACTER_ID,
  getCharacter,
  type CharacterDefinition,
} from "@/content/characters";
import {
  DEFAULT_ENVIRONMENT_ID,
  getEnvironment,
  type EnvironmentDefinition,
} from "@/content/environments";

/**
 * Selection store for the Sentinel Archive (character + environment).
 *
 * A tiny module-level store read via useSyncExternalStore — no extra dependency,
 * and it works inside BOTH React roots (the page and each R3F Canvas), unlike
 * context which does not cross Canvas boundaries.
 *
 * Selections persist to localStorage and are validated against the catalogs.
 */

const CHARACTER_KEY = "pbmk1:character";
const ENVIRONMENT_KEY = "pbmk1:environment";

const listeners = new Set<() => void>();

const validCharacterIds = new Set(CHARACTERS.map((c) => c.id));

function readValidated(key: string, fallback: string, valid: Set<string>): string {
  try {
    const v = localStorage.getItem(key);
    return v && valid.has(v) ? v : fallback;
  } catch {
    return fallback;
  }
}

interface ShowcaseState {
  characterId: string;
  environmentId: string;
}

let state: ShowcaseState = {
  characterId: readValidated(CHARACTER_KEY, DEFAULT_CHARACTER_ID, validCharacterIds),
  environmentId: readValidated(ENVIRONMENT_KEY, DEFAULT_ENVIRONMENT_ID, validEnvironmentIds()),
};

function validEnvironmentIds(): Set<string> {
  return new Set(["cyber-grid", "frost-zone", "shadow-domain", "titan-forge"]);
}

function emit() {
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function getSnapshot(): ShowcaseState {
  return state;
}

function persist(key: string, id: string) {
  try {
    localStorage.setItem(key, id);
  } catch {
    /* private mode */
  }
}

export const showcaseStore = {
  subscribe,
  getSnapshot,
  setCharacter(id: string) {
    if (!validCharacterIds.has(id) || id === state.characterId) return;
    state = { ...state, characterId: id };
    persist(CHARACTER_KEY, id);
    emit();
  },
  setEnvironment(id: string) {
    if (!validEnvironmentIds().has(id) || id === state.environmentId) return;
    state = { ...state, environmentId: id };
    persist(ENVIRONMENT_KEY, id);
    emit();
  },
};

/** Single subscription hook — components derive what they need from the snapshot. */
export function useShowcaseSelection(): ShowcaseState {
  return useSyncExternalStore(subscribe, getSnapshot);
}

export function useCharacterSelection(): CharacterDefinition {
  return getCharacter(useShowcaseSelection().characterId);
}

export function useEnvironmentSelection(): EnvironmentDefinition {
  return getEnvironment(useShowcaseSelection().environmentId);
}
