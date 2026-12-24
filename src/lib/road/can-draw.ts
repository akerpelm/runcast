/** Whether to try the 3D road here, or keep the simple one. */
const LS_SIMPLE_UNTIL = "runcast-simple-road-until";
const TRY_AGAIN_MS = 7 * 24 * 60 * 60 * 1000;

/** Programs that draw 3D on the processor: Chrome's, Linux's two and Windows'. */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|basic render/i;

/** False when 3D would be drawn on the processor, which can freeze the page. */
function hasGraphicsCard(): boolean {
  const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  if (!gl) return false;
  // Chrome ignores the question above for its own software renderer, so read the name too.
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  gl.getExtension("WEBGL_lose_context")?.loseContext(); // browsers allow only a few at once
  return !SOFTWARE.test(name);
}

function wasSlow(now: number): boolean {
  try {
    return now < Number(localStorage.getItem(LS_SIMPLE_UNTIL));
  } catch {
    return false;
  }
}

/** Keeps the simple road for a week, so each visit doesn't start with a stutter. Then 3D gets another try. */
export function rememberSlow(now: number): void {
  try {
    localStorage.setItem(LS_SIMPLE_UNTIL, String(now + TRY_AGAIN_MS));
  } catch { /* storage is blocked: the next visit finds out again */ }
}

export const canDrawRoad = (now: number): boolean => !wasSlow(now) && hasGraphicsCard();
