// Which Claude Code chat a checklist belongs to, what the user calls it, and whether it is still running.
// No `vscode` import, so it can be tested on its own.
//
// Read from Claude Code's own files: `<claude dir>/sessions/<pid>.json` exists while a chat runs (Claude Code
// deletes it on exit) and gives its session id; the chat's transcript, `<claude dir>/projects/<folder>/<session>.jsonl`,
// holds its title: the one it got from Claude ("ai-title", written again every so often) or the one the user gave it
// ("custom-title", "agent-name", written once). Older Claude Code without these files gives no name, and whether
// the chat runs then comes from its process id alone.
import * as fs from 'fs';
import * as path from 'path';
import { claudeDir } from './claudeSetup';
import type { ChatRef } from './model';

interface Running { pid: number; sessionId: string; cwd?: string; procStart?: string; startedAt?: number; name?: string; nameSource?: string }

function pidAlive(pid: number) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e: any) {
    return e?.code === 'EPERM';
  }
}

/** A transcript read so far: where to go on from, and the titles found. */
interface Scan { file: string; offset: number; custom?: string; agent?: string; ai?: string }

const sameDir = (a: string | undefined, b: string) => {
  if (!a) return false;
  const norm = (p: string) => (process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p));
  return norm(a) === norm(b);
};

/**
 * The process and folder in a connector's name for its chat (`<pid>-<folder>`), for checklists saved before they kept
 * their chat. Not a chat in the Claude Code mod: those go by Claude Code's session id, which has no folder in it.
 */
export function keyOf(sessionId: string): { pid: number; cwd: string } | undefined {
  const m = /^(\d+)-(.*[\\/].*)$/.exec(sessionId);
  return m ? { pid: Number(m[1]), cwd: m[2] } : undefined;
}

/** A Claude Code session id, which is what the Claude Code mod names its chats by. */
export const isSessionId = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

/** How a chat is named to the user: its title, or else when it started. Undefined if neither is known. */
export function chatLabel(chat: ChatRef | undefined, now = Date.now()): string | undefined {
  if (chat?.name) return chat.name;
  if (!chat?.startedAt) return undefined;
  const d = new Date(chat.startedAt);
  const time = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const today = new Date(now).toDateString() === d.toDateString();
  return `Chat started ${today ? time : `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${time}`}`;
}

const TITLE_TYPES =['"type":"custom-title"', '"type":"agent-name"', '"type":"ai-title"'];
const CHUNK = 1 << 20;
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 120) : undefined);

export class Chats {
  private scans = new Map<string, Scan>();

  constructor(private dir = claudeDir()) {}

  /** Claude Code's record of the chat running as this process, if it is running. */
  running(pid: number): Running | undefined {
    try {
      const j = JSON.parse(fs.readFileSync(path.join(this.dir, 'sessions', `${pid}.json`), 'utf8'));
      if (j?.pid !== pid || typeof j.sessionId !== 'string') return undefined;
      return { ...j, procStart: typeof j.procStart === 'string' ? j.procStart : undefined };
    } catch {
      return undefined;
    }
  }

  /** The process running this Claude Code session now, if one is (a chat resumed, or restarted with VS Code). */
  runningSession(session: string): Running | undefined {
    try {
      for (const f of fs.readdirSync(path.join(this.dir, 'sessions'))) {
        const m = /^(\d+)\.json$/.exec(f);
        const r = m ? this.running(Number(m[1])) : undefined;
        if (r?.sessionId === session && pidAlive(r.pid)) return r;
      }
    } catch {
      /* no records */
    }
    return undefined;
  }

  /**
   * What is known now about the chat running as process `pid`, building on what was known before (`prev`).
   * Undefined if nothing is: the process is not a Claude Code chat this version of Claude Code tells us about.
   * With `cwd`, only a chat in that folder counts (the id may have been reused by another chat).
   */
  lookup(pid: number, prev?: ChatRef, cwd?: string): ChatRef | undefined {
    if (prev?.pid !== pid) prev = undefined;
    const r = this.running(pid);
    if (!r || (cwd && !sameDir(r.cwd, cwd))) return prev;
    // Another process has the id now: what we knew was about the chat that ended.
    if (prev?.procStart && r.procStart && prev.procStart !== r.procStart) return prev;
    const name = this.title(r.sessionId, r.cwd) ?? (r.nameSource && r.nameSource !== 'derived' ? str(r.name) : undefined);
    const out: ChatRef = { pid, procStart: r.procStart, session: r.sessionId, name: name ?? (prev?.session === r.sessionId ? prev.name : undefined) };
    if (typeof r.startedAt === 'number') out.startedAt = r.startedAt;
    for (const k of Object.keys(out) as (keyof ChatRef)[]) if (out[k] === undefined) delete out[k];
    return out;
  }

  /**
   * Whether the chat is still running. With Claude Code's record of it, that record must still be there and be
   * for the same process start (process ids get reused); without one, the process must still be running.
   */
  isRunning(chat: { pid: number; procStart?: string }): boolean {
    if (!chat.procStart) return pidAlive(chat.pid);
    const r = this.running(chat.pid);
    return !!r && r.procStart === chat.procStart && pidAlive(chat.pid);
  }

  /** The chat's title from its transcript: the user's name for it, else Claude's. */
  title(session: string, cwd?: string): string | undefined {
    const s = this.scan(session, cwd);
    return s && (s.custom ?? s.agent ?? s.ai);
  }

  private transcript(session: string, cwd?: string): string | undefined {
    const name = `${session}.jsonl`;
    const projects = path.join(this.dir, 'projects');
    // Claude Code names the folder after the chat's folder, with everything but letters and digits made "-".
    if (cwd) {
      const guess = path.join(projects, cwd.replace(/[^a-zA-Z0-9]/g, '-'), name);
      if (fs.existsSync(guess)) return guess;
    }
    try {
      for (const d of fs.readdirSync(projects)) {
        const f = path.join(projects, d, name);
        if (fs.existsSync(f)) return f;
      }
    } catch {
      /* no transcripts */
    }
    return undefined;
  }

  /** Reads what was added to the transcript since last time. Only whole lines count, so a line being written waits. */
  private scan(session: string, cwd?: string): Scan | undefined {
    if (!/^[\w-]+$/.test(session)) return undefined;
    let s = this.scans.get(session);
    if (!s || !fs.existsSync(s.file)) {
      const file = this.transcript(session, cwd);
      if (!file) return undefined;
      this.scans.set(session, (s = { file, offset: 0 }));
    }
    let fd: number | undefined;
    try {
      const size = fs.statSync(s.file).size;
      if (size < s.offset) Object.assign(s, { offset: 0, custom: undefined, agent: undefined, ai: undefined });
      fd = fs.openSync(s.file, 'r');
      const buf = Buffer.alloc(CHUNK);
      let rest = Buffer.alloc(0);
      let pos = s.offset;
      while (pos < size) {
        const n = fs.readSync(fd, buf, 0, Math.min(CHUNK, size - pos), pos);
        if (n <= 0) break;
        pos += n;
        const data = rest.length ? Buffer.concat([rest, buf.subarray(0, n)]) : buf.subarray(0, n);
        const end = data.lastIndexOf(0x0a);
        if (end < 0) {
          rest = Buffer.from(data);
          continue;
        }
        for (const line of data.subarray(0, end).toString('utf8').split('\n')) this.take(s, line);
        rest = Buffer.from(data.subarray(end + 1));
        s.offset = pos - rest.length;
      }
    } catch {
      /* unreadable for now: keep what we have */
    } finally {
      if (fd !== undefined) fs.closeSync(fd);
    }
    return s;
  }

  private take(s: Scan, line: string) {
    if (!TITLE_TYPES.some((t) => line.includes(t))) return;
    let j: any;
    try {
      j = JSON.parse(line);
    } catch {
      return;
    }
    if (j?.type === 'custom-title') s.custom = str(j.customTitle) ?? s.custom;
    else if (j?.type === 'agent-name') s.agent = str(j.agentName) ?? s.agent;
    else if (j?.type === 'ai-title') s.ai = str(j.aiTitle) ?? s.ai;
  }
}
