import {
  at,
  circle,
  dark,
  mid,
  motionPart,
  paper,
  path,
  quiet,
  rabbit,
  rect,
  shadow,
  silver,
  signal,
  sprig,
} from "./geometry.mjs"

function scene(environment) {
  return (
    shadow(121, 182, 98) +
    sprig(33, 177, 0.55) +
    rabbit(85, 115, {
      motion: true,
      paw: "chin",
      tilt: -9,
      expression: "curious",
      size: 0.94,
    }) +
    at(152, 100, environment)
  )
}

function document(x, y, shade = paper) {
  return at(
    x,
    y,
    rect(0, 0, 36, 51, 4, shade),
    path("M7 13h20M7 23h17M7 33h12", "none", quiet, 1.8),
  )
}

function clock(x, y, radius = 21) {
  return at(
    x,
    y,
    circle(0, 0, radius, paper),
    path(
      `M0-${radius - 4}v4M0 ${radius - 4}v-4M-${radius - 4} 0h4M${radius - 4} 0h-4`,
      "none",
      quiet,
      1.5,
    ),
    motionPart(true, "clock", path("M0-12V0l9 4", "none", dark, 2.6)),
  )
}

function gateway(waiting) {
  return scene(
    rect(-25, 9, 28, 23, 4, silver) +
      rect(42, 9, 28, 23, 4, dark) +
      path("M3 20h10m7 0h7m7 0h8", "none", quiet, 1.5) +
      motionPart(true, "signal", circle(14, 20, 3, signal, "none")) +
      (waiting
        ? clock(35, -17, 16)
        : path("m17-9 12 12m0-12L17 3", "none", signal, 2.8)),
  )
}

export const recoveryArt = {
  405: () =>
    scene(
      path("M-18 43h73m-36 0V0", "none", quiet, 1.8) +
        motionPart(true, "sign", path("M-13 3h49l13 12-13 12h-49Z", silver)) +
        path("M-5 15h30m14 20 11 6m-11 6 11-6", "none", signal, 2.1),
    ),
  408: () => scene(clock(26, 28, 34)),
  409: () =>
    scene(
      document(-14, -6, silver) +
        document(19, 13) +
        motionPart(
          true,
          "signal",
          path("M28-9h22M39-20V2", "none", signal, 2.8),
        ),
    ),
  410: () =>
    scene(
      path("M-14 64V8c0-19 10-28 26-28C29-20 40-11 40 8v56", silver) +
        path("M-5 45V10C-5-4 2-10 12-10S31-4 31 10v35Z", dark) +
        rect(21, 41, 43, 27, 3, paper) +
        path("M18 41h49M34 51h16", "none", quiet, 1.8),
    ),
  413: () =>
    scene(
      rect(-17, 10, 71, 61, 4, silver) +
        path("M-17 13h71M10 11v24l11-7 10 7V11", "none", dark, 2) +
        motionPart(
          true,
          "signal",
          path("M66 10v60m-4-60h8m-8 60h8", "none", signal, 2),
        ),
    ),
  422: () =>
    scene(
      rect(-16, -12, 69, 74, 6, paper) +
        rect(-7, 0, 15, 15, 2, silver) +
        rect(-7, 24, 15, 15, 2, silver) +
        path("M15 8h29M15 31h29m-41 17h33", "none", quiet, 2) +
        motionPart(true, "signal", circle(54, 40, 6, mid)),
    ),
  502: () => gateway(false),
  504: () => gateway(true),
  "expired-link": () =>
    scene(
      path("M-16-2h68v55H-16Z", silver) +
        path("M-3 13h16m7 14h20m-3-17 8 7m-8 0 8-7", "none", dark, 2.6) +
        clock(48, 57, 15),
    ),
}
