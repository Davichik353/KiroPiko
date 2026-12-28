import { BotEngine } from "../../mochi/engine";
import { drawServiceSprite, spriteIndex } from "./sprites";
import { drawPlayingAvatar } from "./play-avatar";
import { drawAvatar, drawHead } from "./avatar";
import { State } from "../../core/state";
import { fittedScale } from "./rig";
import { interactionMode } from "./state";
import { drawFootball, playMotion, type PlayActivity } from "./play";

/** Preserve the existing state, emote, spring and desktop lifecycle contracts. */
export class NovaCharacter extends BotEngine {
  peeking = false;
  serviceId: string | null = null;
  private playActivity: PlayActivity | null = null;
  private activitySince = 0;
  get activity(): PlayActivity | null { return this.playActivity; }
  set activity(value: PlayActivity | null) {
    if (value === this.playActivity) return;
    this.playActivity = value;
    this.activitySince = performance.now() / 1000;
  }
  private readonly phase = Math.random() * Math.PI * 2;
  private readonly motionPreference = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  private get reducedMotion(): boolean { return this.motionPreference?.matches ?? false; }
  override applyDance(ctx: CanvasRenderingContext2D, width: number, height: number) {
    // The capsule also tips towards the cursor. Reserve room for tall ears on the upbeat.
    if (!this.reducedMotion) super.applyDance(ctx, width, height, this.peeking ? .4 : 1);
  }
  /** Visible idle companions keep breathing; hidden panels still park their loop. */
  override get busy(): boolean {
    const reduced = this.reducedMotion;
    return !reduced && (!!this.activity || super.busy || this.state === "idle");
  }
  override draw(ctx: CanvasRenderingContext2D, width: number, height: number) {
    const rawScale = State.settings.novaCharacterScale;
    const scale = Number.isFinite(rawScale) ? Math.max(.7, Math.min(1.1, rawScale)) : 1;
    ctx.save();
    const fit = this.isMini || this.peeking ? 1 : fittedScale(scale, this.outfit, width, height);
    if (fit !== 1) {
      ctx.translate(width / 2, height * .9);
      ctx.scale(fit, fit);
      ctx.translate(-width / 2, -height * .9);
    }
    const eye = this.eyeOverride;
    const reaction = !State.novaQuietActive && performance.now() < State.novaReactionUntil ? State.novaReaction : null;
    const emote = reaction ?? this.permanentEmote ?? (eye === "happy" ? "happy" : eye === "heart" ? "love" : eye === "wink" ? "wink" : eye === "line" ? "annoyed" : eye === "star" ? "proud" : eye === "dot" ? "surprised" : eye === "tired" ? "yawn" : null);
    const mode = interactionMode(State.novaListening, this.state === "thinking", State.novaSpeaking);
    const index = this.activity === "football" ? 2 : mode === "listening" ? 6 : mode === "speaking" ? 1 : spriteIndex(this.state, emote, this.waveUntil > performance.now() / 1000);
    if (this.peeking) {
      // Spring-smoothed yaw/pitch follow the cursor without moving out of the capsule.
      const yaw = this.reducedMotion ? 0 : this.yaw;
      const pitch = this.reducedMotion ? 0 : this.pitch;
      ctx.translate(width / 2 + yaw * width * .06, height / 2 - pitch * height * .06);
      ctx.rotate(yaw * .10);
      ctx.scale(1 - Math.abs(yaw) * .08, 1 - Math.abs(pitch) * .04);
      ctx.translate(-width / 2, -height / 2);
      drawHead(ctx, index, this.outfit, width, height);
      ctx.restore();
      return;
    }
    const t = performance.now() / 1000;
    const reduced = this.reducedMotion;
    const playTime = reduced ? 0 : t - this.activitySince;
    const breath = reduced || this.activity ? 0 : Math.sin(t * 1.65 + this.phase);
    const dancing = State.novaMusicPlaying && !State.novaQuietActive && this.state === "idle" && !this.activity && !reduced;
    const sway = reduced || this.activity || State.novaQuietActive ? 0 : dancing ? Math.sin(t * 5) * .065 : Math.sin(t * 0.8 + this.phase) * 0.015;
    ctx.save();
    const step = this.activity && !reduced ? playMotion(this.activity, playTime).bounce * height : 0;
    ctx.translate(width / 2 + (reduced ? 0 : this.ox * width * 0.15 + this.yaw * width * 0.025), height / 2 + (reduced ? 0 : this.oy * width * 0.15) + breath * height * 0.008 + step);
    // The inherited engine deforms a round mascot. Keep the illustrated body
    // upright and proportional; only explicit play and dance add movement.
    ctx.rotate(reduced ? 0 : this.activity ? this.tilt + this.roll * 0.15 : dancing ? sway * .4 : 0);
    ctx.scale(1, 1 + breath * 0.004);
    ctx.translate(-width / 2, -height / 2);
    const serviceDrawn = this.serviceId && drawServiceSprite(ctx, this.serviceId, width, height);
    const playDrawn = !serviceDrawn && this.activity && drawPlayingAvatar(ctx, this.activity, playTime, width, height, this.isMini ? "none" : this.outfit);
    if (!serviceDrawn && !playDrawn) drawAvatar(ctx, index, this.isMini ? "none" : this.outfit, width, height, this.peeking,
      this.activity && !reduced ? playMotion(this.activity, playTime) : undefined);
    ctx.restore();
    if (this.activity === "football") drawFootball(ctx, width, height, playTime, fit);
    ctx.restore();
  }
}
