import { drawSkin, skinFor, hasUserSkin } from "../../mochi/skins";
import { makeHead } from "../../mochi/outfits";
import type { Outfit } from "../../mochi/wardrobe";
import { KIRO_RIG, type RigPose, type RigPlacement } from "./rig";

/** Shared vector pieces, measured from the actual face; Android uses the same JSON. */
export function drawRigAccessories(ctx: CanvasRenderingContext2D, outfit: Outfit, pose: RigPose, p: RigPlacement, layer: "front" | "behind", profile = false, bust = false) {
  const skin = hasUserSkin(outfit) ? skinFor(outfit) : undefined;
  if (skin) {
    // Skin coordinates are relative to the face. Follow the eye landmarks in every pose.
    const head = makeHead(p.eyeSpan * 1.25);
    const state = { presence: 1, morph: 0 };
    ctx.save();
    ctx.translate(p.originX + pose.eye[0] * p.scale, p.originY + pose.eye[1] * p.scale);
    ctx.rotate(pose.angle);
    if (layer === "front") drawSkin(ctx, skin, head, state, "body");
    drawSkin(ctx, skin, head, state, layer);
    ctx.restore();
    return;
  }
  for (const shape of KIRO_RIG.accessories[outfit] ?? []) {
    if (shape.layer !== layer) continue;
    if (shape.crop && shape.crop !== (bust ? "bust" : "full")) continue;
    if (shape.view && shape.view !== (profile ? "profile" : "straight")) continue;
    const anchor = shape.anchor === "neck" ? pose.neck : pose.eye;
    ctx.save();
    ctx.translate(p.originX + anchor[0] * p.scale, p.originY + anchor[1] * p.scale);
    if (shape.anchor !== "neck") ctx.rotate(pose.angle);
    ctx.scale(p.eyeSpan / 100, p.eyeSpan / 100);
    ctx.lineWidth = shape.lineWidth; ctx.lineJoin = "round"; ctx.lineCap = "round";
    const path = shape.path ? new Path2D(shape.path) : new Path2D();
    if (shape.ellipse) path.ellipse(shape.ellipse[0], shape.ellipse[1], shape.ellipse[2], shape.ellipse[3], 0, 0, Math.PI * 2);
    if (shape.rect) path.roundRect(shape.rect[0], shape.rect[1], shape.rect[2], shape.rect[3], shape.rect[4]);
    if (shape.fill !== "none") { ctx.fillStyle = shape.fill; ctx.fill(path); }
    if (shape.stroke !== "none" && shape.lineWidth > 0) { ctx.strokeStyle = shape.stroke; ctx.stroke(path); }
    ctx.restore();
  }
}
