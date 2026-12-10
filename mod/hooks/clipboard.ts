// "Paste screenshot": saves the image on the clipboard to a PNG file, with the system's own tools.
// A mod can't read a pasted image or write binary files itself, so register.tsx runs one of three fixed
// commands with $.process.run (written out whole there, one for each system). This file holds what is
// around them: which system this is, how to read what they print, and what to tell the user.

export type Platform = 'windows' | 'mac' | 'linux'

/** From the OS environment variable (Windows sets it) and, elsewhere, what `uname -s` printed. */
export function platformFrom(osVar: string | undefined, uname: string | undefined): Platform {
  if (osVar === 'Windows_NT') return 'windows'
  return /darwin/i.test(uname ?? '') ? 'mac' : 'linux'
}

/** How to put a screenshot on the clipboard, in a few words. */
export const COPY_HINT: Record<Platform, string> = {
  windows: 'Press Win+Shift+S, pick an area, then try again.',
  mac: 'Press Cmd+Ctrl+Shift+4, pick an area, then try again.',
  linux: 'Copy a screenshot to the clipboard, then try again.',
}

/** What the command printed: "ok", "none", "notool", or undefined if it didn't run. */
export const pasteResult = (stdout: string | undefined) => /\b(ok|none|notool)\s*$/.exec(stdout ?? '')?.[1]

/** What to say when nothing was pasted. */
export function noImage(p: Platform, result: string | undefined): string {
  if (result === 'notool') return 'To paste screenshots, install wl-clipboard (Wayland) or xclip (X11). Or type the file path.'
  if (!result) return 'Could not read the clipboard. Type the screenshot\'s file path instead.'
  return `No image on the clipboard. ${COPY_HINT[p]}`
}
