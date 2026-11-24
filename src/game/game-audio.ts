import {useEffect, useLayoutEffect, useRef} from 'react';
import type {Game} from './model';

const AUDIO_ROOT = import.meta.env.BASE_URL + 'assets/game/audio/';
const MUSIC = {
  clinic: 0.66,
  consultation: 0.49,
  examination: 0.55,
  study: 0.62,
  pharmacy: 0.60,
  dream: 0.65,
  settlement: 0.57,
} as const;
const EFFECTS = {
  page: 0.53,
  inquiry: 0.61,
  'observe-match': 0.59,
  'observe-review': 0.54,
  'pulse-hit': 0.73,
  'needle-center': 0.68,
  'needle-recorded': 0.61,
  drawer: 0.62,
  'brew-pour': 0.56,
  closure: 0.65,
  'arrival-cough': 0.55,
} as const;
type Track = keyof typeof MUSIC;
type Effect = keyof typeof EFFECTS;

const TRACK_BY_ROUTE: Partial<Record<string, Track>> = {
  title: 'clinic', opening: 'clinic', home: 'clinic', queue: 'clinic', ledger: 'clinic', upgrade: 'clinic',
  visit: 'consultation', listen: 'consultation', ask: 'consultation', revisit: 'consultation',
  observe: 'examination', pulseReady: 'examination', pulseResult: 'examination', evidence: 'examination', diagnose: 'examination',
  library: 'study', bookshop: 'study', book: 'study', read: 'study', readResult: 'study', growth: 'study', abilityMap: 'study',
  inventory: 'pharmacy', route: 'pharmacy', formula: 'pharmacy', adjust: 'pharmacy', dispense: 'pharmacy', communicate: 'pharmacy',
  needleSelect: 'pharmacy', needleResult: 'pharmacy',
  masters: 'dream', master: 'dream', lessonConfirm: 'dream', dream: 'dream', lessonDone: 'dream',
  settlement: 'settlement', closeDay: 'settlement', records: 'settlement', record: 'settlement',
  careDiary: 'settlement', patientMail: 'settlement',
};

function musicFor(game: Game, route: string): Track | null | undefined {
  if (route === 'settings' || route === 'saves') return undefined;
  if (route === 'pulse' || route === 'needle' || route === 'pause') return null;
  const session = game.activeDreamId ? game.dreamSessions?.[game.activeDreamId] : undefined;
  if (route === 'dream' && session && !session.paused) {
    if (session.skill === 'pulse' && session.phase === 'active' && session.pulse.elapsed < 9) return null;
    if (session.skill === 'needle' && session.needle.reason && (session.phase === 'ready' || session.phase === 'active') && session.needle.shots.length < 3) return null;
  }
  return TRACK_BY_ROUTE[route] ?? 'clinic';
}

type SoundGraph = {context: AudioContext; music: GainNode; effects: GainNode};
type PlayingMusic = {source: AudioBufferSourceNode; gain: GainNode; track: Track; start: number; offset: number};

class Soundscape {
  private graph?: SoundGraph;
  private musicEnabled = false;
  private sfxEnabled = false;
  private inPage = true;
  private track: Track | null = 'clinic';
  private playing?: PlayingMusic;
  private fading = new Set<PlayingMusic>();
  private musicStartsAfter = 0;
  private musicRequest?: object;
  private offsets: Partial<Record<Track, number>> = {};
  private voice: HTMLAudioElement | null = null;
  private musicBuffers = new Map<Track, AudioBuffer>();
  private inFlightMusic = new Map<Track, Promise<AudioBuffer>>();
  private effectBuffers = new Map<Effect, Promise<AudioBuffer>>();
  private effectsWarmed = false;
  private effectGeneration = 0;
  private activeEffects = new Set<AudioBufferSourceNode>();
  private effectTimes = new Map<Effect, number>();

  get isEnabled() { return this.musicEnabled || this.sfxEnabled; }

  configure(music: boolean, sfx: boolean, track: Track | null | undefined) {
    const trackChanged = track !== undefined && track !== this.track;
    if (track !== undefined) this.track = track;
    this.musicEnabled = music;
    this.sfxEnabled = sfx;
    if (!music) this.stopMusic(true);
    if (!sfx) this.stopEffects();
    if (trackChanged) this.stopMusic(track === null);
    if (!music && !sfx) return;
    this.refreshMusic();
  }

  unlock() {
    if (!this.inPage || document.hidden) return;
    try {
      if (!this.graph) {
        const Audio = window.AudioContext ?? (window as Window & {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
        if (!Audio) return;
        const context = new Audio();
        const music = context.createGain();
        const effects = context.createGain();
        music.connect(context.destination);
        effects.connect(context.destination);
        this.graph = {context, music, effects};
        this.mix(true);
        context.addEventListener('statechange', () => {
          if (context.state === 'running') this.refreshMusic();
        });
      }
      const {context} = this.graph;
      if (context.state !== 'running') void context.resume().then(() => this.refreshMusic()).catch(() => {});
      else this.refreshMusic();
    } catch { /* Playback is optional on hosts without an available audio output. */ }
  }

  setPageActive(active: boolean) {
    this.inPage = active;
    if (!active || document.hidden) {
      this.stopMusic(true);
      this.stopEffects();
      const voice = this.voice;
      this.voice = null;
      voice?.pause();
      this.mix(true);
    } else if ((this.musicEnabled || this.sfxEnabled) && this.graph) {
      this.unlock();
    }
  }

  setVoice(player: HTMLAudioElement, playing: boolean) {
    if (playing) {
      const previous = this.voice;
      this.voice = player;
      if (previous && previous !== player) previous.pause();
    } else if (this.voice === player) {
      this.voice = null;
    } else {
      return;
    }
    this.mix(false);
  }

  private mix(immediate: boolean) {
    if (!this.graph) return;
    const {context, music, effects} = this.graph;
    for (const [gain, value] of [[music.gain, this.voice ? 0.17 : 1], [effects.gain, this.voice ? 0.28 : 1]] as const) {
      const now = context.currentTime;
      gain.cancelScheduledValues(now);
      if (immediate) gain.setValueAtTime(value, now);
      else gain.setTargetAtTime(value, now, this.voice ? 0.045 : 0.16);
    }
  }

  private decoding(file: string) {
    const context = this.graph!.context;
    return fetch(AUDIO_ROOT + file).then(response => {
      if (!response.ok) throw new Error('Audio asset unavailable');
      return response.arrayBuffer();
    }).then(data => context.decodeAudioData(data));
  }

  private pullMusic(track: Track): Promise<AudioBuffer> {
    const cached = this.musicBuffers.get(track);
    if (cached) {
      this.musicBuffers.delete(track);
      this.musicBuffers.set(track, cached);
      return Promise.resolve(cached);
    }
    const pending = this.inFlightMusic.get(track);
    if (pending) return pending;
    const decoded = this.decoding(track + '.mp3').then(buffer => {
      this.musicBuffers.set(track, buffer);
      // Bound the decoded loops retained in memory on mobile.
      if (this.musicBuffers.size > 2) this.musicBuffers.delete(this.musicBuffers.keys().next().value!);
      return buffer;
    }).finally(() => this.inFlightMusic.delete(track));
    this.inFlightMusic.set(track, decoded);
    return decoded;
  }

  private pullEffect(cue: Effect) {
    const cached = this.effectBuffers.get(cue);
    if (cached) return cached;
    const decoded = this.decoding(cue + '.wav').catch(error => {
      this.effectBuffers.delete(cue);
      throw error;
    });
    this.effectBuffers.set(cue, decoded);
    return decoded;
  }

  private audioLive() {
    return this.inPage && !document.hidden && this.graph?.context.state === 'running';
  }

  private canPlayMusic() { return this.musicEnabled && this.audioLive(); }

  private canPlaySfx() { return this.sfxEnabled && this.audioLive(); }

  private refreshMusic() {
    if (!this.audioLive()) return;
    if (this.sfxEnabled && !this.effectsWarmed) {
      this.effectsWarmed = true;
      for (const cue of Object.keys(EFFECTS) as Effect[]) void this.pullEffect(cue).catch(() => {});
    }
    if (!this.canPlayMusic()) return;
    const track = this.track;
    if (!track || this.playing?.track === track || this.musicRequest) return;
    const request = {};
    this.musicRequest = request;
    void this.pullMusic(track).then(buffer => {
      if (this.musicRequest !== request || !this.canPlayMusic() || this.track !== track) return;
      const {context, music} = this.graph!;
      const start = Math.max(context.currentTime, this.musicStartsAfter);
      const source = context.createBufferSource();
      const gain = context.createGain();
      const offset = (this.offsets[track] ?? 0) % buffer.duration;
      source.buffer = buffer;
      source.loop = true;
      source.connect(gain).connect(music);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(MUSIC[track], start + 0.34);
      const playback = {source, gain, track, start, offset};
      source.onended = () => {
        this.fading.delete(playback);
        source.disconnect();
        gain.disconnect();
      };
      source.start(start, offset);
      this.playing = playback;
    }).catch(() => {}).finally(() => {
      if (this.musicRequest === request) this.musicRequest = undefined;
    });
  }

  private stopMusic(immediate: boolean) {
    this.musicRequest = undefined;
    const playing = this.playing;
    if (!this.graph) return;
    const {context} = this.graph;
    const now = context.currentTime;
    if (immediate) {
      this.musicStartsAfter = now;
      for (const outgoing of this.fading) outgoing.source.stop(now);
      this.fading.clear();
    }
    if (!playing) return;
    const stopAt = immediate ? now : now + 0.12;
    this.musicStartsAfter = stopAt;
    this.offsets[playing.track] = playing.offset + Math.max(0, stopAt - playing.start);
    const volume = playing.gain.gain;
    volume.cancelScheduledValues(now);
    volume.setValueAtTime(volume.value, now);
    volume.linearRampToValueAtTime(0, stopAt);
    playing.source.stop(stopAt);
    if (!immediate) this.fading.add(playing);
    this.playing = undefined;
  }

  private stopEffects() {
    this.effectGeneration += 1;
    for (const source of this.activeEffects) source.stop();
    this.activeEffects.clear();
  }

  play(cue: Effect) {
    if (!this.canPlaySfx()) return;
    const at = performance.now();
    if (at - (this.effectTimes.get(cue) ?? -Infinity) < (cue === 'pulse-hit' ? 32 : 85)) return;
    this.effectTimes.set(cue, at);
    const generation = this.effectGeneration;
    void this.pullEffect(cue).then(buffer => {
      if (!this.canPlaySfx() || this.effectGeneration !== generation || performance.now() - at > 280) return;
      const {context, effects} = this.graph!;
      const source = context.createBufferSource();
      const gain = context.createGain();
      source.buffer = buffer;
      gain.gain.value = EFFECTS[cue];
      source.connect(gain).connect(effects);
      source.onended = () => {
        this.activeEffects.delete(source);
        source.disconnect();
        gain.disconnect();
      };
      this.activeEffects.add(source);
      source.start();
    }).catch(() => {});
  }
}

const soundscape = new Soundscape();
export const playGameSound = (cue: Effect) => soundscape.play(cue);
export const unlockGameAudio = () => soundscape.unlock();
export const setGameVoicePlaying = (player: HTMLAudioElement, playing: boolean) => soundscape.setVoice(player, playing);

export function useGameAudio(game: Game, displayRoute = game.route) {
  const track = musicFor(game, displayRoute);
  const lastVisit = useRef({id: game.lastVisitId, count: game.visits.length});
  useLayoutEffect(() => {
    soundscape.configure(game.settings.music, game.settings.sfx, track);
  }, [game.settings.music, game.settings.sfx, track]);
  useEffect(() => {
    const activate = (event: Event) => {
      if (event.isTrusted && soundscape.isEnabled) soundscape.unlock();
    };
    const visibility = () => soundscape.setPageActive(!document.hidden);
    const hide = () => soundscape.setPageActive(false);
    const show = () => soundscape.setPageActive(true);
    document.addEventListener('click', activate, true);
    document.addEventListener('pointerup', activate, true);
    document.addEventListener('keydown', activate, true);
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', hide);
    window.addEventListener('pageshow', show);
    visibility();
    return () => {
      hide();
      document.removeEventListener('click', activate, true);
      document.removeEventListener('pointerup', activate, true);
      document.removeEventListener('keydown', activate, true);
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', hide);
      window.removeEventListener('pageshow', show);
    };
  }, []);
  useEffect(() => {
    const previous = lastVisit.current;
    lastVisit.current = {id: game.lastVisitId, count: game.visits.length};
    if (game.route === 'settlement' && game.lastVisitId && game.lastVisitId !== previous.id &&
        game.visits.length > previous.count && game.visits.at(-1)?.id === game.lastVisitId) {
      playGameSound('closure');
    }
  }, [game.route, game.lastVisitId, game.visits]);
}
