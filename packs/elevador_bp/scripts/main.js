import {
  world, system, CommandPermissionLevel, CustomCommandStatus,
} from "@minecraft/server";
import { PANEL_ID } from "./lib/config.js";
import { handleInteract, onPanelPlaced, onPanelBroken } from "./elevator.js";
import { darGuia } from "./guia.js";
import { clearSignalsOnLoad } from "./signal.js";
import { warn } from "./log.js";

system.beforeEvents.startup.subscribe(({ blockComponentRegistry, customCommandRegistry }) => {
  blockComponentRegistry.registerCustomComponent(PANEL_ID, {
    onPlayerInteract: handleInteract,
    onPlace: onPanelPlaced,
    onPlayerBreak: onPanelBroken,
  });

  try {
    customCommandRegistry.registerCommand(
      {
        name: "elev:manual",
        description: "Get the Elevator Guide / Recebe o Guia do Elevador",
        permissionLevel: CommandPermissionLevel.Any,
        cheatsRequired: false,
      },
      (origin) => {
        const player = origin.sourceEntity;
        if (player?.typeId !== "minecraft:player") return { status: CustomCommandStatus.Failure };
        system.run(() => darGuia(player));
        return { status: CustomCommandStatus.Success };
      },
    );
  } catch (e) {
    warn("registerManualCommand", e);
  }
});

try {
  world.afterEvents.worldLoad.subscribe(() => {
    system.runTimeout(() => {
      try {
        clearSignalsOnLoad();
      } catch (e) { warn("clearSignalsOnLoad", e); }
    }, 100);
  });
} catch (e) {
  warn("worldLoad", e);
}
