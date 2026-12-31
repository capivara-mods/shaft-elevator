import { world } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { MSG } from "./lib/config.js";
import { isInCabin } from "./lib/cabin.js";
import { floorLabel, nameKey, sanitizeName } from "./lib/names.js";
import { warn } from "./log.js";
import { listFloors, floorName, withDim, panelsOf, tryTrip, say } from "./elevator.js";

export async function openMenu(player, ctx) {
  const { dim } = ctx;
  const floors = listFloors(ctx);
  const labels = floors.map((f) => floorLabel(floorName(withDim(dim, f.panels)), f.y));
  const hereIdx = floors.findIndex((f) => f.here);
  const hereLabel = hereIdx >= 0 ? labels[hereIdx] : floorLabel(undefined, ctx.floor.y);

  const form = new ActionFormData()
    .title({ translate: MSG.F_TITULO })
    .body({ translate: MSG.F_CORPO, with: { rawtext: [hereLabel] } });
  floors.forEach((f, i) => {
    form.button(f.here
      ? { rawtext: [labels[i], { text: " " }, { translate: MSG.F_AQUI }] }
      : labels[i]);
  });
  form.button({ translate: MSG.F_RENOMEAR });
  form.button({ translate: MSG.F_FECHAR });

  let res;
  try {
    res = await form.show(player);
  } catch (e) {
    warn("form.show(menu)", e);
    return;
  }
  if (res.canceled || res.selection === undefined) return;
  if (!player.isValid) return;

  const sel = res.selection;
  const inside = () => isInCabin(player.location, ctx.floor);

  if (sel < floors.length) {
    const target = floors[sel];
    if (target.here) return;
    if (!inside()) return say(player, { translate: MSG.FORA });
    tryTrip(player, ctx, target);
    return;
  }
  if (sel === floors.length) {
    if (!inside()) return say(player, { translate: MSG.FORA });
    const current = hereIdx >= 0 ? floorName(withDim(dim, floors[hereIdx].panels)) : undefined;
    await renameFloor(player, ctx, current);
  }
}

// O nome é do andar: fica gravado em todos os Painéis dele.
async function renameFloor(player, ctx, current) {
  const form = new ModalFormData()
    .title({ translate: MSG.F_NOME_TITULO })
    .textField({ translate: MSG.F_NOME_CAMPO }, "", { defaultValue: current ?? "" });
  let res;
  try {
    res = await form.show(player);
  } catch (e) {
    warn("form.show(rename)", e);
    return;
  }
  if (res.canceled || !res.formValues) return;
  if (!player.isValid) return;
  const name = sanitizeName(res.formValues[0]);
  try {
    for (const p of panelsOf(ctx.dim, ctx.floor)) world.setDynamicProperty(nameKey(ctx.dim.id, p), name);
  } catch (e) {
    warn("rename.setDynamicProperty", e);
    return;
  }
  say(player, { translate: MSG.NOME_SALVO, with: { rawtext: [floorLabel(name, ctx.floor.y)] } });
}
