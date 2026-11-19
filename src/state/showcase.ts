import { useSyncExternalStore } from "react";
import {
  CHARACTERS,
  DEFAULT_CHARACTER_ID,
  getCharacter,
  type CharacterDefinition,
} from "@/content/characters";
import {
  DEFAULT_ENVIRONMENT_ID,
  ENVIRONMENTS,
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
// Derived from the catalog, not hardcoded: adding a sector must not silently
// reset the stored theme to the default (audit ARCH-004).
const validEnvironmentIds = () => new Set(ENVIRONMENTS.map((e) => e.id));
const VIEW_KEY = "pbmk1:view";
const VIEWS = new Set(["default", "warfront", "skyline"]);

function readValidated<T extends string>(key: string, fallback: T, valid: Set<string>): T {
  try {
    const v = localStorage.getItem(key);
    return v && valid.has(v) ? (v as T) : fallback;
  } catch {
    return fallback;
  }
}

interface ShowcaseState {
  characterId: string;
  environmentId: string;
  viewMode: "default" | "warfront" | "skyline";
}

let state: ShowcaseState = {
  characterId: readValidated(CHARACTER_KEY, DEFAULT_CHARACTER_ID, validCharacterIds),
  environmentId: readValidated(ENVIRONMENT_KEY, DEFAULT_ENVIRONMENT_ID, validEnvironmentIds()),
  viewMode: readValidated(VIEW_KEY, "default", VIEWS),
};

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
    const homeEnv = CHARACTERS.find((c) => c.id === id)?.envId;
    state = {
      ...state,
      characterId: id,
      // theme + sentinel + backdrop stay matched: a new sentinel brings its
      // home sector theme along (still manually overridable afterwards)
      environmentId: homeEnv && validEnvironmentIds().has(homeEnv) ? homeEnv : state.environmentId,
    };
    persist(CHARACTER_KEY, id);
    if (homeEnv) persist(ENVIRONMENT_KEY, state.environmentId);
    emit();
  },
  setEnvironment(id: string) {
    if (!validEnvironmentIds().has(id) || id === state.environmentId) return;
    state = { ...state, environmentId: id };
    persist(ENVIRONMENT_KEY, id);
    emit();
  },
  setView(v: ShowcaseState["viewMode"]) {
    if (!VIEWS.has(v) || state.viewMode === v) return;
    state = { ...state, viewMode: v };
    persist(VIEW_KEY, v);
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

export type ViewMode = ShowcaseState["viewMode"];
export function useViewMode(): ViewMode {
  return useShowcaseSelection().viewMode;
}
