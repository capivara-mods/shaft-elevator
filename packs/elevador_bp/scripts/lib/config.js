export const PANEL_ID = "elev:painel";
export const FLOOR_ID = "elev:piso";
export const MAX_TRAVELERS = 12;
export const MAX_FLOOR_CELLS = 64;
export const CABIN_HEIGHT = 3;
export const SIGNAL_STATE = "elev:sinal";
export const SIGNAL_TICKS = 60;
export const PASS_TAG = "elev:passavel";
export const PANEL_BUSY_TICKS = 60;
export const PLAYER_COOLDOWN_TICKS = 20;
export const JUMP_DELAY_TICKS = 7;
export const ARRIVE_DELAY_TICKS = 13;
export const FADE = Object.freeze({ fadeInTime: 0.3, holdTime: 0.4, fadeOutTime: 0.3 });
export const NAME_MAX = 24;
export const EXCLUDED_TYPES = Object.freeze(["minecraft:wither", "minecraft:ender_dragon", "minecraft:armor_stand", "minecraft:npc"]);
export const SOUND_MOTOR = "elev.motor";
export const SOUND_DING = "elev.ding";
export const SOUND_ERROR = "note.bass";

export const MSG = Object.freeze({
  FORA: "elev.msg.fora",
  SEM_ACIMA: "elev.msg.sem_acima",
  SEM_ABAIXO: "elev.msg.sem_abaixo",
  PISO_ORIGEM: "elev.msg.piso_origem",
  GRANDE: "elev.msg.grande",
  PISO_DESTINO: "elev.msg.piso_destino",
  BLOQUEADO: "elev.msg.bloqueado",
  LAVA: "elev.msg.lava",
  SUMIU: "elev.msg.sumiu",
  EM_USO: "elev.msg.em_uso",
  SUBINDO: "elev.msg.subindo",
  DESCENDO: "elev.msg.descendo",
  CHEGADA: "elev.msg.chegada",
  ANDAR_Y: "elev.andar_y",
  NOME_SALVO: "elev.msg.nome_salvo",
  F_TITULO: "elev.form.titulo",
  F_CORPO: "elev.form.corpo",
  F_AQUI: "elev.form.aqui",
  F_RENOMEAR: "elev.form.renomear",
  F_FECHAR: "elev.form.fechar",
  F_NOME_TITULO: "elev.form.nome_titulo",
  F_NOME_CAMPO: "elev.form.nome_campo",
});
